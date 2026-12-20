import { memo, Suspense, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { RailwayRouteData } from "../route/railwayRoute";
import { getCenteredPlatformDistance } from "../route/routeUtilities";
import type { TrainPoseRef } from "../simulation/TrainController";
import type { StationArchitectureConfig } from "./stationConfig";
import { StationPlatform } from "./StationPlatform";
import { StationStructure } from "./StationStructure";
import { StationRoof } from "./StationRoof";
import { StationSignage } from "./StationSignage";
import { DepartureBoard } from "./DepartureBoard";
import { StationFurniture } from "./StationFurniture";
import { StationLighting } from "./StationLighting";
import { StationSurroundings } from "./StationSurroundings";

export interface RailwayStationProps {
  config: StationArchitectureConfig;
  route: RailwayRouteData;
  coachCount: number;
  isActiveStop?: boolean;
  poseRef?: React.MutableRefObject<TrainPoseRef>;
}

const VISIBILITY_RADIUS_SQ = 940 * 940;

/**
 * Reusable, modular Indian high-speed railway station assembly.
 * Automatically aligns to the spline route and culls geometry beyond 940m fog horizon
 * with zero React re-renders during travel.
 */
export const RailwayStation = memo(function RailwayStation({
  config,
  route,
  coachCount,
  isActiveStop = false,
  poseRef,
}: RailwayStationProps) {
  const groupRef = useRef<THREE.Group>(null);

  const { position, quaternion } = useMemo(() => {
    const centerDist = getCenteredPlatformDistance(config.stopDistance, coachCount);
    const sample = route.getSampleAtDistance(centerDist);

    const basis = new THREE.Matrix4().makeBasis(sample.right, sample.up, sample.tangent);
    const quat = new THREE.Quaternion().setFromRotationMatrix(basis);

    // Train max half-width = 1.58m; inner platform edge sits at 1.76m (18cm door clearance)
    const lateralCenter = config.platformSide * (1.76 + config.platformWidth * 0.5);
    const pos = sample.position.clone().addScaledVector(sample.right, lateralCenter);

    return { position: pos, quaternion: quat };
  }, [config, route, coachCount]);

  useFrame(({ camera }) => {
    const g = groupRef.current;
    if (!g) return;
    const camDistSq = g.position.distanceToSquared(camera.position);
    const trainDistSq = poseRef ? g.position.distanceToSquared(poseRef.current.leadPosition) : camDistSq;
    const shouldShow = Math.min(camDistSq, trainDistSq) <= VISIBILITY_RADIUS_SQ;
    if (g.visible !== shouldShow) {
      g.visible = shouldShow;
    }
  });

  // Suspend departure board cleanly under the open glass vault (zero soffit clipping)
  const boardLocalPos: [number, number, number] = [
    -config.platformSide * 0.85,
    5.65,
    config.canopyOffsetZ + config.canopyLength * 0.5 - 5.5,
  ];

  return (
    <group
      ref={groupRef}
      name={`railway-station-${config.id}`}
      position={position}
      quaternion={quaternion}
    >
      <StationPlatform config={config} />
      <StationStructure config={config} />
      <StationRoof config={config} />
      <StationSignage config={config} isActiveStop={isActiveStop} />
      <DepartureBoard
        position={boardLocalPos}
        rotationY={0.28 * config.platformSide}
        trainName={config.departureInfo.trainName}
        stationName={config.stationName}
        platformNumber={config.platformNumber}
        status={
          config.departureInfo.arrivalMessage
            ? config.departureInfo.status
            : isActiveStop
            ? "At Platform"
            : config.departureInfo.status
        }
        nextStation={config.departureInfo.nextStation}
        arrivalMessage={config.departureInfo.arrivalMessage}
      />
      <StationFurniture config={config} />
      <StationLighting config={config} />
      <Suspense fallback={null}>
        <StationSurroundings
          config={config}
          stationPosition={position}
          stationQuaternion={quaternion}
        />
      </Suspense>
    </group>
  );
});
