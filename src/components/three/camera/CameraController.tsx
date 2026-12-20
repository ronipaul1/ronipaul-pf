import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  BRIDGE_RIVER_CENTER_DIST,
  BRIDGE_SPAN_HALF_LENGTH,
} from "../config/environmentConfig";
import type { RailwayRouteData } from "../route/railwayRoute";
import { PORTFOLIO_STATIONS } from "../route/stationDefinitions";
import type { TrainPoseRef } from "../simulation/TrainController";
import { STATION_CONFIG_BY_ID } from "../stations/stationConfig";
import {
  chooseOpenSideSign,
  enforceCameraClearance,
  resolveDynamicSideOffset,
} from "./cameraCollision";
import {
  AUTO_DEPARTURE_REVEAL,
  AUTO_TOUR_SEQUENCE,
  CAMERA_DAMPING,
  computeResponsiveFov,
  FREE_ORBIT_LIMITS,
  SIMPLIFIED_TRACKING_SPEC,
  TRAVEL_CAMERA_PRESETS,
  type CameraFrameSpec,
  type CameraMode,
  type TravelSubShot,
} from "./cameraConfig";
import { getStationCameraPreset } from "./stationCameraPresets";

export interface CameraControllerHandle {
  resetCamera: () => void;
}

interface CameraControllerProps {
  mode: CameraMode;
  poseRef: React.MutableRefObject<TrainPoseRef>;
  route: RailwayRouteData;
  coachCount: number;
  simplifiedMotion: boolean;
  /** Reserves right-side space on desktop and upper-half framing on mobile during pre-boarding. */
  boardingShowcase?: boolean;
}

const _worldUp = new THREE.Vector3(0, 1, 0);
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

function dampFactor(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}

function projectSpecToWorld(
  spec: CameraFrameSpec,
  aspect: number,
  isArrival: boolean,
  boardingShowcase: boolean,
  leadPos: THREE.Vector3,
  leadFwd: THREE.Vector3,
  rightVec: THREE.Vector3,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
): void {
  const isPortrait = aspect > 0 && aspect < 0.95;
  const portraitWeight = isPortrait ? Math.min(1, (0.95 - aspect) / 0.5) : 0;

  // On narrow portrait screens, pull slightly ahead and center target closer to the train nose
  let fwdOffset = spec.forwardOffset + (isArrival ? portraitWeight * 3.5 : 0);
  let latOffset = spec.lateralOffset;
  let heightOffset = spec.heightOffset;
  const tgtFwdOffset =
    isArrival && portraitWeight > 0
      ? THREE.MathUtils.lerp(spec.targetForwardOffset, -9.5, portraitWeight * 0.65)
      : spec.targetForwardOffset;
  let tgtLatOffset =
    isArrival && portraitWeight > 0
      ? THREE.MathUtils.lerp(spec.targetLateralOffset, Math.sign(spec.targetLateralOffset) * 2.2, portraitWeight * 0.7)
      : spec.targetLateralOffset;
  let tgtHeightOffset = spec.targetHeightOffset;

  if (boardingShowcase) {
    if (isPortrait) {
      // Frame bullet nose + Home Junction canopy centered cleanly in the upper mobile viewport
      fwdOffset += 7.2;
      latOffset += 1.2;
      heightOffset += 0.65;
      tgtLatOffset += 0.4;
      tgtHeightOffset -= 1.85;
    } else {
      // Desktop landscape: aim slightly rightward along platform canopy so nose frames cleanly left of the Boarding Pass
      fwdOffset += 1.4;
      latOffset += 1.8;
      heightOffset += 1.05;
      tgtLatOffset += 6.2;
      tgtHeightOffset += 0.35;
    }
  }

  outPos
    .copy(leadPos)
    .addScaledVector(leadFwd, fwdOffset)
    .addScaledVector(rightVec, latOffset);
  outPos.y = leadPos.y + heightOffset;

  outTarget
    .copy(leadPos)
    .addScaledVector(leadFwd, tgtFwdOffset)
    .addScaledVector(rightVec, tgtLatOffset);
  outTarget.y = leadPos.y + tgtHeightOffset;
}

function resolveAutoTravelShot(elapsedTourSec: number, routeDistance: number): TravelSubShot {
  // Showcase river & elevated viaduct bridge panorama while crossing the river valley
  if (Math.abs(routeDistance - BRIDGE_RIVER_CENTER_DIST) <= BRIDGE_SPAN_HALF_LENGTH + 25) {
    return "birdseye";
  }

  const totalCycle = AUTO_TOUR_SEQUENCE.reduce((acc, s) => acc + s.durationSec, 0);
  const t = ((elapsedTourSec % totalCycle) + totalCycle) % totalCycle;
  let accum = 0;
  for (const entry of AUTO_TOUR_SEQUENCE) {
    accum += entry.durationSec;
    if (t < accum) return entry.shot;
  }
  return "chase";
}

/**
 * Unified Phase 6 camera system orchestrating Cinematic Auto, manual tracking angles
 * (Chase, Front, Side, Driver's Cabin, Bird's-eye), station arrival framing, and Free Orbit.
 * Guarantees only one camera controller updates the active camera at any time.
 */
export const CameraController = forwardRef<CameraControllerHandle, CameraControllerProps>(
  function CameraController(
    { mode, poseRef, route, coachCount, simplifiedMotion, boardingShowcase = false },
    ref
  ) {
    const controlsRef = useRef<OrbitControlsImpl | null>(null);
    const { camera, size } = useThree();

    const smoothedPosRef = useRef(new THREE.Vector3());
    const smoothedTargetRef = useRef(new THREE.Vector3());
    const initializedRef = useRef(false);
    const prevModeRef = useRef<CameraMode>(mode);
    const modeElapsedRef = useRef(0);
    const autoTourElapsedRef = useRef(0);
    const lastLeadPosRef = useRef(new THREE.Vector3());
    const stickySideSignRef = useRef<1 | -1>(1);
    const lastSideEvalDistRef = useRef(-999);
    const resetRequestedRef = useRef(false);
    const forceSnapNextFrameRef = useRef(false);

    const resolveActiveFrame = (
      activeMode: CameraMode,
      dt: number
    ): {
      spec: CameraFrameSpec;
      isCabin: boolean;
      isArrival: boolean;
      isStoppedAtStation: boolean;
    } => {
      const pose = poseRef.current;
      const status = pose.status;
      const isStopped =
        status === "Idle" ||
        status === "Ready to Depart" ||
        status === "At Station" ||
        status === "Journey Completed";

      // Update side choice conservatively every ~35m so curves never jitter lateral orientation
      if (Math.abs(pose.routeDistance - lastSideEvalDistRef.current) > 35) {
        stickySideSignRef.current = chooseOpenSideSign(
          pose.leadPosition,
          pose.leadForward,
          pose.routeDistance
        );
        lastSideEvalDistRef.current = pose.routeDistance;
      }

      if (activeMode === "auto") {
        if (isStopped) {
          autoTourElapsedRef.current = 0;
          return {
            spec: getStationCameraPreset(pose.currentStationIndex),
            isCabin: false,
            isArrival: true,
            isStoppedAtStation: true,
          };
        }

        const destPreset = getStationCameraPreset(pose.destinationStationIndex);
        if (
          (status === "Approaching Station" || status === "Arriving") &&
          pose.remainingDistance <= destPreset.arrivalTriggerDistance
        ) {
          return {
            spec: destPreset,
            isCabin: false,
            isArrival: true,
            isStoppedAtStation: false,
          };
        }

        if (simplifiedMotion) {
          return {
            spec: SIMPLIFIED_TRACKING_SPEC,
            isCabin: false,
            isArrival: false,
            isStoppedAtStation: false,
          };
        }

        if (status === "Departing") {
          const originStation = PORTFOLIO_STATIONS[pose.currentStationIndex];
          const originSide = originStation
            ? STATION_CONFIG_BY_ID[originStation.id]?.platformSide ?? 1
            : 1;
          return {
            spec: {
              ...AUTO_DEPARTURE_REVEAL,
              lateralOffset: originSide * Math.abs(AUTO_DEPARTURE_REVEAL.lateralOffset),
            },
            isCabin: false,
            isArrival: false,
            isStoppedAtStation: false,
          };
        }

        if (status === "Traveling") {
          autoTourElapsedRef.current += dt;
        }

        const shot = resolveAutoTravelShot(autoTourElapsedRef.current, pose.routeDistance);
        const base = TRAVEL_CAMERA_PRESETS[shot];
        if (shot === "side") {
          const sideSign = stickySideSignRef.current;
          return {
            spec: {
              ...base,
              lateralOffset:
                sideSign * resolveDynamicSideOffset(Math.abs(base.lateralOffset), sideSign, pose.routeDistance),
            },
            isCabin: false,
            isArrival: false,
            isStoppedAtStation: false,
          };
        }

        return {
          spec: base,
          isCabin: false,
          isArrival: false,
          isStoppedAtStation: false,
        };
      }

      if (activeMode === "side") {
        const base = TRAVEL_CAMERA_PRESETS.side;
        const sideSign = stickySideSignRef.current;
        return {
          spec: {
            ...base,
            lateralOffset:
              sideSign * resolveDynamicSideOffset(Math.abs(base.lateralOffset), sideSign, pose.routeDistance),
          },
          isCabin: false,
          isArrival: false,
          isStoppedAtStation: isStopped,
        };
      }

      if (activeMode === "cabin") {
        return {
          spec: TRAVEL_CAMERA_PRESETS.cabin,
          isCabin: true,
          isArrival: false,
          isStoppedAtStation: isStopped,
        };
      }

      const presetKey = activeMode === "free" ? "front" : activeMode;
      return {
        spec: TRAVEL_CAMERA_PRESETS[presetKey],
        isCabin: false,
        isArrival: false,
        isStoppedAtStation: isStopped,
      };
    };

    useImperativeHandle(
      ref,
      () => ({
        resetCamera: () => {
          autoTourElapsedRef.current = 0;
          modeElapsedRef.current = 0;
          resetRequestedRef.current = true;
        },
      }),
      []
    );

    useEffect(() => {
      if (prevModeRef.current !== mode) {
        modeElapsedRef.current = 0;
        if (mode === "cabin") {
          // Snap straight into cab perspective instead of sliding laterally through walls/poles
          forceSnapNextFrameRef.current = true;
        }
        if (mode === "free" && controlsRef.current) {
          // Hand off control target seamlessly to OrbitControls without any snap jump
          controlsRef.current.target.copy(smoothedTargetRef.current);
          controlsRef.current.update();
        }
        prevModeRef.current = mode;
      }
    }, [mode]);

    useFrame((_, rawDelta) => {
      const dt = Math.min(rawDelta, 0.12);
      modeElapsedRef.current += dt;

      const pose = poseRef.current;
      _fwd.copy(pose.leadForward);
      if (_fwd.lengthSq() < 0.0001) {
        _fwd.set(0, 0, 1);
      } else {
        _fwd.normalize();
      }
      _right.crossVectors(_worldUp, _fwd);
      if (_right.lengthSq() < 0.0001) {
        _right.set(1, 0, 0);
      } else {
        _right.normalize();
      }

      const aspect = size.height > 0 ? size.width / size.height : 16 / 9;

      // Initialize smoothed state from the live initial frame once
      if (!initializedRef.current) {
        const initFrame = resolveActiveFrame(mode, 0);
        projectSpecToWorld(
          initFrame.spec,
          aspect,
          initFrame.isArrival,
          boardingShowcase,
          pose.leadPosition,
          _fwd,
          _right,
          _desiredPos,
          _desiredTarget
        );
        enforceCameraClearance(_desiredPos, {
          route,
          coachCount,
          leadPosition: pose.leadPosition,
          leadForward: _fwd,
          routeDistance: pose.routeDistance,
          isCabinView: initFrame.isCabin,
        });
        smoothedPosRef.current.copy(_desiredPos);
        smoothedTargetRef.current.copy(_desiredTarget);
        lastLeadPosRef.current.copy(pose.leadPosition);
        camera.position.copy(_desiredPos);
        camera.lookAt(_desiredTarget);
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.fov = computeResponsiveFov(initFrame.spec.fov, aspect);
          camera.updateProjectionMatrix();
        }
        initializedRef.current = true;
        return;
      }

      const routeJumpSq = lastLeadPosRef.current.distanceToSquared(pose.leadPosition);
      lastLeadPosRef.current.copy(pose.leadPosition);
      const isRouteTeleport = routeJumpSq > 40 * 40;

      // Free Orbit mode: OrbitControls exclusively drives the camera
      if (mode === "free") {
        const controls = controlsRef.current;
        if (resetRequestedRef.current || isRouteTeleport) {
          resetRequestedRef.current = false;
          const isAtStation =
            pose.status === "At Station" ||
            pose.status === "Ready to Depart" ||
            pose.status === "Journey Completed";
          const fallbackSpec = isAtStation
            ? getStationCameraPreset(pose.currentStationIndex)
            : TRAVEL_CAMERA_PRESETS.front;
          projectSpecToWorld(
            fallbackSpec,
            aspect,
            isAtStation,
            false,
            pose.leadPosition,
            _fwd,
            _right,
            _desiredPos,
            _desiredTarget
          );
          enforceCameraClearance(_desiredPos, {
            route,
            coachCount,
            leadPosition: pose.leadPosition,
            leadForward: _fwd,
            routeDistance: pose.routeDistance,
          });
          camera.position.copy(_desiredPos);
          if (controls) {
            controls.target.copy(_desiredTarget);
            controls.update();
          }
        }

        if (controls) {
          controls.enabled = true;
          const minTargetY = pose.leadPosition.y + FREE_ORBIT_LIMITS.minTargetHeightAboveTrack;
          if (controls.target.y < minTargetY) {
            controls.target.y = minTargetY;
          }
          enforceCameraClearance(camera.position, {
            route,
            coachCount,
            leadPosition: pose.leadPosition,
            leadForward: _fwd,
            routeDistance: pose.routeDistance,
          });
          controls.update();
          smoothedTargetRef.current.copy(controls.target);
        }

        smoothedPosRef.current.copy(camera.position);

        if (camera instanceof THREE.PerspectiveCamera) {
          const targetFov = computeResponsiveFov(40, aspect);
          if (Math.abs(camera.fov - targetFov) > 0.03) {
            camera.fov = THREE.MathUtils.lerp(
              camera.fov,
              targetFov,
              dampFactor(CAMERA_DAMPING.fovRate, dt)
            );
            camera.updateProjectionMatrix();
          }
        }
        return;
      }

      // Automated / Preset modes: disable OrbitControls completely so controllers never conflict
      if (controlsRef.current) {
        controlsRef.current.enabled = false;
      }

      const active = resolveActiveFrame(mode, dt);
      projectSpecToWorld(
        active.spec,
        aspect,
        active.isArrival,
        boardingShowcase,
        pose.leadPosition,
        _fwd,
        _right,
        _desiredPos,
        _desiredTarget
      );

      enforceCameraClearance(_desiredPos, {
        route,
        coachCount,
        leadPosition: pose.leadPosition,
        leadForward: _fwd,
        routeDistance: pose.routeDistance,
        isCabinView: active.isCabin,
      });

      const forceSnap =
        resetRequestedRef.current || forceSnapNextFrameRef.current || isRouteTeleport;
      if (forceSnap) {
        resetRequestedRef.current = false;
        forceSnapNextFrameRef.current = false;
        smoothedPosRef.current.copy(_desiredPos);
        smoothedTargetRef.current.copy(_desiredTarget);
      } else {
        let posRate: number = CAMERA_DAMPING.normalPosRate;
        let targetRate: number = CAMERA_DAMPING.normalTargetRate;

        if (active.isCabin) {
          posRate = CAMERA_DAMPING.cabinPosRate;
          targetRate = CAMERA_DAMPING.cabinTargetRate;
        } else if (simplifiedMotion) {
          posRate = CAMERA_DAMPING.reducedMotionPosRate;
          targetRate = CAMERA_DAMPING.reducedMotionTargetRate;
        } else if (modeElapsedRef.current < 1.0) {
          posRate = CAMERA_DAMPING.modeTransitionPosRate;
          targetRate = CAMERA_DAMPING.modeTransitionTargetRate;
        } else if (active.isArrival) {
          posRate = CAMERA_DAMPING.stationArrivalPosRate;
          targetRate = CAMERA_DAMPING.stationArrivalTargetRate;
        }

        const alphaPos = dampFactor(posRate, dt);
        const alphaTarget = dampFactor(targetRate, dt);
        smoothedPosRef.current.lerp(_desiredPos, alphaPos);
        smoothedTargetRef.current.lerp(_desiredTarget, alphaTarget);
      }

      camera.position.copy(smoothedPosRef.current);
      camera.lookAt(smoothedTargetRef.current);

      if (camera instanceof THREE.PerspectiveCamera) {
        const targetFov = computeResponsiveFov(active.spec.fov, aspect);
        if (forceSnap) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        } else if (Math.abs(camera.fov - targetFov) > 0.03) {
          camera.fov = THREE.MathUtils.lerp(
            camera.fov,
            targetFov,
            dampFactor(CAMERA_DAMPING.fovRate, dt)
          );
          camera.updateProjectionMatrix();
        }
      }
    });

    return (
      <OrbitControls
        ref={controlsRef}
        makeDefault={false}
        enabled={mode === "free"}
        enableDamping
        dampingFactor={0.075}
        minDistance={FREE_ORBIT_LIMITS.minDistance}
        maxDistance={FREE_ORBIT_LIMITS.maxDistance}
        maxPolarAngle={FREE_ORBIT_LIMITS.maxPolarAngle}
        minPolarAngle={FREE_ORBIT_LIMITS.minPolarAngle}
      />
    );
  }
);
