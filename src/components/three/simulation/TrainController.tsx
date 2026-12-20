import { useEffect, useImperativeHandle, useMemo, useRef, forwardRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { RailwayRouteData } from "../route/railwayRoute";
import {
  PORTFOLIO_STATIONS,
  resolveLegMotionProfile,
  SIMULATION_DEFAULTS,
  type StationStopDefinition,
} from "../route/stationDefinitions";
import {
  computeCoachPlacement,
  computeGangwayTransform,
  type CoachPlacement,
} from "../route/routeUtilities";
import { COACH_GAP } from "../train/trainConstants";
import { createGangwayGeometry } from "../train/TrainGeometry";
import { createTrainMaterials } from "../train/TrainMaterials";
import { CoachController } from "./CoachController";
import {
  applyWheelRotationFromDistance,
  collectCoachWheelTargets,
  type WheelTarget,
} from "./WheelAnimation";

export type JourneyStatus =
  | "Idle"
  | "Ready to Depart"
  | "Departing"
  | "Traveling"
  | "Approaching Station"
  | "Arriving"
  | "At Station"
  | "Paused"
  | "Journey Completed";

export interface SimulationTelemetry {
  status: JourneyStatus;
  currentStationIndex: number;
  destinationStationIndex: number;
  currentSpeed: number;
  targetSpeed: number;
  distanceTraveled: number;
  routeDistance: number;
  remainingDistance: number;
  speedMultiplier: number;
  currentStation: StationStopDefinition;
  destinationStation: StationStopDefinition;
}

export interface TrainSimulationHandle {
  depart: () => void;
  pause: () => void;
  resume: () => void;
  nextStation: () => void;
  restart: () => void;
  jumpToStation: (stationIndex: number) => void;
  setSpeedMultiplier: (mult: number) => void;
}

export interface TrainPoseRef {
  leadPosition: THREE.Vector3;
  leadForward: THREE.Vector3;
  speed: number;
  routeDistance: number;
  status: JourneyStatus;
  currentStationIndex: number;
  destinationStationIndex: number;
  remainingDistance: number;
}

interface TrainControllerProps {
  route: RailwayRouteData;
  coachCount: number;
  lightsEnabled: boolean;
  doorOpenAmount?: number;
  initialStationIndex?: number;
  poseRef: React.MutableRefObject<TrainPoseRef>;
  onTelemetry: (telemetry: SimulationTelemetry) => void;
}

/** Computes forward arc distance along a closed railway loop. */
function loopForwardDistance(fromDist: number, toDist: number, totalLength: number): number {
  if (totalLength <= 0) return Math.max(0, toDist - fromDist);
  const raw = toDist - fromDist;
  return raw >= -0.05 ? Math.max(0, raw) : raw + totalLength;
}

/**
 * Delta-time railway physics & spline kinematics controller.
 * Moves each coach independently along the route via front/rear bogie sampling,
 * drives wheel rotations from cumulative distance, and manages station stops.
 */
export const TrainController = forwardRef<TrainSimulationHandle, TrainControllerProps>(
  function TrainController(
    {
      route,
      coachCount,
      lightsEnabled,
      doorOpenAmount = 0,
      initialStationIndex = 0,
      poseRef,
      onTelemetry,
    },
    ref
  ) {
    const materials = useMemo(() => createTrainMaterials(), []);
    const gangwayGeom = useMemo(() => createGangwayGeometry(COACH_GAP + 0.14, 7), []);

    useEffect(() => {
      return () => {
        materials.dispose();
        gangwayGeom.dispose();
      };
    }, [materials, gangwayGeom]);

    const coachRefs = useRef<Array<THREE.Group | null>>([]);
    const gangwayRefs = useRef<Array<THREE.Mesh | null>>([]);
    const wheelTargetsRef = useRef<WheelTarget[]>([]);

    const clampedInitIdx = Math.max(0, Math.min(PORTFOLIO_STATIONS.length - 1, initialStationIndex));
    const initDestIdx = (clampedInitIdx + 1) % PORTFOLIO_STATIONS.length;
    const initStatus: JourneyStatus = clampedInitIdx === 0 ? "Ready to Depart" : "At Station";

    const simRef = useRef({
      status: initStatus as JourneyStatus,
      previousMovingStatus: "Traveling" as JourneyStatus,
      currentStationIndex: clampedInitIdx,
      destinationStationIndex: initDestIdx,
      routeDistance: PORTFOLIO_STATIONS[clampedInitIdx].stopDistance,
      distanceTraveled: PORTFOLIO_STATIONS[clampedInitIdx].stopDistance - PORTFOLIO_STATIONS[0].stopDistance,
      currentSpeed: 0,
      targetSpeed: 0,
      speedMultiplier: 1,
      legMaxSpeed: SIMULATION_DEFAULTS.maxSpeed as number,
      legAcceleration: SIMULATION_DEFAULTS.acceleration as number,
      legDeceleration: SIMULATION_DEFAULTS.deceleration as number,
      isReturnLeg: false,
      lastUiPushTime: 0,
    });

    const configureActiveLegKinematics = () => {
      const s = simRef.current;
      const origin = PORTFOLIO_STATIONS[s.currentStationIndex] ?? PORTFOLIO_STATIONS[0];
      const dest = PORTFOLIO_STATIONS[s.destinationStationIndex] ?? PORTFOLIO_STATIONS[0];
      const legDist = loopForwardDistance(origin.stopDistance, dest.stopDistance, route.totalLength);
      const profile = resolveLegMotionProfile(origin.id, dest.id, legDist);
      s.legMaxSpeed = profile.maxSpeed;
      s.legAcceleration = profile.acceleration;
      s.legDeceleration = profile.deceleration;
      s.isReturnLeg = profile.isReturnLeg;
    };

    const scratchPlacements = useMemo<CoachPlacement[]>(
      () =>
        Array.from({ length: coachCount }, () => ({
          position: new THREE.Vector3(),
          quaternion: new THREE.Quaternion(),
          forward: new THREE.Vector3(0, 0, 1),
        })),
      [coachCount]
    );

    const gangwayPos = useMemo(() => new THREE.Vector3(), []);
    const gangwayQuat = useMemo(() => new THREE.Quaternion(), []);

    const syncPoseSnapshot = () => {
      const s = simRef.current;
      const destStation = PORTFOLIO_STATIONS[s.destinationStationIndex] ?? PORTFOLIO_STATIONS[0];
      poseRef.current.speed = s.currentSpeed;
      poseRef.current.routeDistance = s.routeDistance;
      poseRef.current.status = s.status;
      poseRef.current.currentStationIndex = s.currentStationIndex;
      poseRef.current.destinationStationIndex = s.destinationStationIndex;
      poseRef.current.remainingDistance = loopForwardDistance(
        s.routeDistance,
        destStation.stopDistance,
        route.totalLength
      );
    };

    const buildTelemetry = (): SimulationTelemetry => {
      syncPoseSnapshot();
      const s = simRef.current;
      const destStation = PORTFOLIO_STATIONS[s.destinationStationIndex] ?? PORTFOLIO_STATIONS[0];
      const currStation = PORTFOLIO_STATIONS[s.currentStationIndex] ?? PORTFOLIO_STATIONS[0];
      const remaining = loopForwardDistance(
        s.routeDistance,
        destStation.stopDistance,
        route.totalLength
      );

      return {
        status: s.status,
        currentStationIndex: s.currentStationIndex,
        destinationStationIndex: s.destinationStationIndex,
        currentSpeed: s.currentSpeed,
        targetSpeed: s.targetSpeed,
        distanceTraveled: s.distanceTraveled,
        routeDistance: s.routeDistance,
        remainingDistance: remaining,
        speedMultiplier: s.speedMultiplier,
        currentStation: currStation,
        destinationStation: destStation,
      };
    };

    const syncTrainTransforms = () => {
      const s = simRef.current;
      for (let i = 0; i < coachCount; i++) {
        const placement = computeCoachPlacement(
          route,
          s.routeDistance,
          i,
          coachCount,
          scratchPlacements[i]
        );
        const coachObj = coachRefs.current[i];
        if (coachObj) {
          coachObj.position.copy(placement.position);
          coachObj.quaternion.copy(placement.quaternion);
        }
      }

      for (let i = 0; i < coachCount - 1; i++) {
        const gMesh = gangwayRefs.current[i];
        if (gMesh) {
          computeGangwayTransform(
            scratchPlacements[i].position,
            scratchPlacements[i].forward,
            scratchPlacements[i + 1].position,
            scratchPlacements[i + 1].forward,
            gangwayPos,
            gangwayQuat
          );
          gMesh.position.copy(gangwayPos);
          gMesh.quaternion.copy(gangwayQuat);
        }
      }

      applyWheelRotationFromDistance(wheelTargetsRef.current, s.distanceTraveled);

      poseRef.current.leadPosition.copy(scratchPlacements[0].position);
      poseRef.current.leadForward.copy(scratchPlacements[0].forward);
      syncPoseSnapshot();
    };

    // Collect wheelset refs & place train cleanly whenever coachCount changes
    useEffect(() => {
      const targets: WheelTarget[] = [];
      for (let i = 0; i < coachCount; i++) {
        const group = coachRefs.current[i];
        if (group) {
          targets.push(...collectCoachWheelTargets(group, i === coachCount - 1));
        }
      }
      wheelTargetsRef.current = targets;
      syncTrainTransforms();
      onTelemetry(buildTelemetry());
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [coachCount, route]);

    useImperativeHandle(
      ref,
      () => ({
        depart: () => {
          const s = simRef.current;
          if (
            s.status !== "Ready to Depart" &&
            s.status !== "Idle" &&
            s.status !== "At Station" &&
            s.status !== "Journey Completed"
          ) {
            return;
          }
          s.destinationStationIndex = (s.currentStationIndex + 1) % PORTFOLIO_STATIONS.length;
          configureActiveLegKinematics();
          s.status = "Departing";
          s.targetSpeed = s.legMaxSpeed * s.speedMultiplier;
          onTelemetry(buildTelemetry());
        },
        pause: () => {
          const s = simRef.current;
          if (
            s.status === "Departing" ||
            s.status === "Traveling" ||
            s.status === "Approaching Station" ||
            s.status === "Arriving"
          ) {
            s.previousMovingStatus = s.status;
            s.status = "Paused";
            onTelemetry(buildTelemetry());
          }
        },
        resume: () => {
          const s = simRef.current;
          if (s.status !== "Paused") return;
          s.status = s.previousMovingStatus;
          onTelemetry(buildTelemetry());
        },
        nextStation: () => {
          const s = simRef.current;
          if (
            s.status !== "At Station" &&
            s.status !== "Ready to Depart" &&
            s.status !== "Journey Completed"
          ) {
            return;
          }
          s.destinationStationIndex = (s.currentStationIndex + 1) % PORTFOLIO_STATIONS.length;
          configureActiveLegKinematics();
          s.status = "Departing";
          s.targetSpeed = s.legMaxSpeed * s.speedMultiplier;
          onTelemetry(buildTelemetry());
        },
        restart: () => {
          const s = simRef.current;
          s.status = "Ready to Depart";
          s.previousMovingStatus = "Traveling";
          s.currentStationIndex = 0;
          s.destinationStationIndex = 1 % PORTFOLIO_STATIONS.length;
          s.routeDistance = PORTFOLIO_STATIONS[0].stopDistance;
          s.distanceTraveled = 0;
          s.currentSpeed = 0;
          s.targetSpeed = 0;
          syncTrainTransforms();
          onTelemetry(buildTelemetry());
        },
        jumpToStation: (stationIndex: number) => {
          const idx = Math.max(0, Math.min(PORTFOLIO_STATIONS.length - 1, stationIndex));
          const s = simRef.current;
          s.currentStationIndex = idx;
          s.destinationStationIndex = (idx + 1) % PORTFOLIO_STATIONS.length;
          s.status = idx === 0 ? "Ready to Depart" : "At Station";
          s.previousMovingStatus = "Traveling";
          s.routeDistance = PORTFOLIO_STATIONS[idx].stopDistance;
          s.distanceTraveled = PORTFOLIO_STATIONS[idx].stopDistance - PORTFOLIO_STATIONS[0].stopDistance;
          s.currentSpeed = 0;
          s.targetSpeed = 0;
          syncTrainTransforms();
          onTelemetry(buildTelemetry());
        },
        setSpeedMultiplier: (mult: number) => {
          const s = simRef.current;
          s.speedMultiplier = mult;
          if (s.status === "Departing" || s.status === "Traveling") {
            s.targetSpeed = s.legMaxSpeed * mult;
          }
          onTelemetry(buildTelemetry());
        },
      }),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [coachCount, route]
    );

    useFrame((state, delta) => {
      const s = simRef.current;
      const dt = Math.min(delta, 0.06);

      const isMovingState =
        s.status === "Departing" ||
        s.status === "Traveling" ||
        s.status === "Approaching Station" ||
        s.status === "Arriving";

      if (isMovingState && dt > 0) {
        const dest = PORTFOLIO_STATIONS[s.destinationStationIndex] ?? PORTFOLIO_STATIONS[0];
        const remaining = loopForwardDistance(s.routeDistance, dest.stopDistance, route.totalLength);

        const maxV = s.legMaxSpeed * s.speedMultiplier;
        const accel = s.legAcceleration * s.speedMultiplier;
        const decel = s.legDeceleration * Math.max(1, s.speedMultiplier * 0.9);

        // Dynamic kinematic braking curve with clean final approach speed so train stops decisively
        const rawBrakeCap = Math.sqrt(Math.max(0, 2 * decel * Math.max(0, remaining)));
        const vBrakeCap = remaining < 1.25 ? Math.max(1.35, rawBrakeCap) : rawBrakeCap;
        const desiredSpeed = Math.min(maxV, vBrakeCap);
        s.targetSpeed = desiredSpeed;

        if (s.currentSpeed < desiredSpeed) {
          s.currentSpeed = Math.min(desiredSpeed, s.currentSpeed + accel * dt);
        } else {
          s.currentSpeed = Math.max(desiredSpeed, s.currentSpeed - decel * dt);
        }

        // Prevent overshooting on slow frames
        s.currentSpeed = Math.min(s.currentSpeed, vBrakeCap);

        const stepDist = Math.min(Math.max(0, remaining), s.currentSpeed * dt);
        s.routeDistance =
          route.totalLength > 0
            ? (s.routeDistance + stepDist) % route.totalLength
            : s.routeDistance + stepDist;
        s.distanceTraveled += stepDist;

        const nextRemaining = loopForwardDistance(
          s.routeDistance,
          dest.stopDistance,
          route.totalLength
        );

        if (
          nextRemaining <= SIMULATION_DEFAULTS.stopSnapTolerance ||
          stepDist >= remaining - SIMULATION_DEFAULTS.stopSnapTolerance
        ) {
          s.routeDistance = dest.stopDistance;
          s.currentSpeed = 0;
          s.targetSpeed = 0;
          s.currentStationIndex = s.destinationStationIndex;
          s.destinationStationIndex = (s.currentStationIndex + 1) % PORTFOLIO_STATIONS.length;
          s.isReturnLeg = false;
          s.legMaxSpeed = SIMULATION_DEFAULTS.maxSpeed;
          s.legAcceleration = SIMULATION_DEFAULTS.acceleration;
          s.legDeceleration = SIMULATION_DEFAULTS.deceleration;
          s.status = "At Station";
          syncTrainTransforms();
          onTelemetry(buildTelemetry());
          s.lastUiPushTime = state.clock.elapsedTime;
          return;
        }

        // Update semantic journey phase based on remaining distance & speed
        if (nextRemaining <= SIMULATION_DEFAULTS.arrivingMeters) {
          s.status = "Arriving";
        } else if (
          nextRemaining <=
          Math.max(SIMULATION_DEFAULTS.approachBufferMeters, (s.currentSpeed * s.currentSpeed) / (2 * decel) + 18)
        ) {
          s.status = "Approaching Station";
        } else if (s.currentSpeed < maxV * 0.45) {
          s.status = "Departing";
        } else {
          s.status = "Traveling";
        }

        syncTrainTransforms();
      }

      // Throttle telemetry notifications to ~10 Hz while moving
      const elapsed = state.clock.elapsedTime;
      if (isMovingState && elapsed - s.lastUiPushTime >= 0.1) {
        s.lastUiPushTime = elapsed;
        onTelemetry(buildTelemetry());
      }
    });

    const coachIndices = useMemo(
      () => Array.from({ length: coachCount }, (_, i) => i),
      [coachCount]
    );

    const gangwayIndices = useMemo(
      () => Array.from({ length: Math.max(0, coachCount - 1) }, (_, i) => i),
      [coachCount]
    );

    return (
      <group name="rp-developer-express-sim">
        {coachIndices.map((idx) => (
          <CoachController
            key={idx}
            ref={(el) => {
              coachRefs.current[idx] = el;
            }}
            index={idx}
            coachCount={coachCount}
            lightsEnabled={lightsEnabled}
            doorOpenAmount={doorOpenAmount}
            materials={materials}
          />
        ))}

        {gangwayIndices.map((idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              gangwayRefs.current[idx] = el;
            }}
            geometry={gangwayGeom}
            material={materials.rubberGangway}
            castShadow
          />
        ))}
      </group>
    );
  }
);
