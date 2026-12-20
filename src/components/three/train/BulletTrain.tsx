import { useEffect, useMemo } from "react";
import {
  COACH_GAP,
  DEFAULT_COACH_COUNT,
  MAX_COACH_COUNT,
  MIN_COACH_COUNT,
  PASSENGER_COACH_LENGTH,
} from "./trainConstants";
import { createGangwayGeometry } from "./TrainGeometry";
import { createTrainMaterials } from "./TrainMaterials";
import { DrivingCoach } from "./DrivingCoach";
import { PassengerCoach } from "./PassengerCoach";

export interface BulletTrainProps {
  /** Total number of units including front & rear driving coaches (default: 4) */
  coachCount?: number;
  /** Toggle headlights & tail lights */
  lightsEnabled?: boolean;
  /** Normalized door open amount [0..1] for boarding animations */
  doorOpenAmount?: number;
  /** Wheel spin angle in radians (used in Phase 3 simulation) */
  wheelRotation?: number;
}

/**
 * Complete RP Developer Express consist assembly.
 *
 * Units are spaced symmetrically around Z = 0 with flexible ribbed inter-car
 * gangways bridging every coach pair. Individual coaches remain independently
 * positionable for curved-track spline traversal in Phase 3.
 */
export function BulletTrain({
  coachCount = DEFAULT_COACH_COUNT,
  lightsEnabled = true,
  doorOpenAmount = 0,
  wheelRotation = 0,
}: BulletTrainProps) {
  const clampedCount = Math.max(MIN_COACH_COUNT, Math.min(MAX_COACH_COUNT, coachCount));
  const materials = useMemo(() => createTrainMaterials(), []);
  const gangwayGeom = useMemo(() => createGangwayGeometry(COACH_GAP + 0.14, 7), []);

  useEffect(() => {
    return () => {
      materials.dispose();
      gangwayGeom.dispose();
    };
  }, [materials, gangwayGeom]);

  const coachPitch = PASSENGER_COACH_LENGTH + COACH_GAP;
  const frontCoachZ = ((clampedCount - 1) * coachPitch) / 2;

  const intermediateIndices = useMemo(() => {
    const arr: number[] = [];
    for (let i = 1; i < clampedCount - 1; i++) {
      arr.push(i);
    }
    return arr;
  }, [clampedCount]);

  const gangwayZPositions = useMemo(() => {
    const positions: number[] = [];
    for (let i = 0; i < clampedCount - 1; i++) {
      const leadingCoachZ = frontCoachZ - i * coachPitch;
      positions.push(leadingCoachZ - PASSENGER_COACH_LENGTH / 2 - COACH_GAP / 2);
    }
    return positions;
  }, [clampedCount, frontCoachZ, coachPitch]);

  const rearCoachZ = frontCoachZ - (clampedCount - 1) * coachPitch;

  return (
    <group name="rp-developer-express">
      {/* Front Driving Coach (+Z forward) */}
      <DrivingCoach
        position={[0, 0, frontCoachZ]}
        orientation="front"
        lightsEnabled={lightsEnabled}
        doorOpenAmount={doorOpenAmount}
        wheelRotation={wheelRotation}
        materials={materials}
      />

      {/* Intermediate Passenger Coaches */}
      {intermediateIndices.map((idx) => (
        <PassengerCoach
          key={idx}
          position={[0, 0, frontCoachZ - idx * coachPitch]}
          hasPantograph={idx === 1 || idx === clampedCount - 2}
          doorOpenAmount={doorOpenAmount}
          wheelRotation={wheelRotation}
          materials={materials}
        />
      ))}

      {/* Rear Driving Coach (-Z rear) */}
      <DrivingCoach
        position={[0, 0, rearCoachZ]}
        orientation="rear"
        lightsEnabled={lightsEnabled}
        doorOpenAmount={doorOpenAmount}
        wheelRotation={wheelRotation}
        materials={materials}
      />

      {/* Flexible ribbed inter-car gangways */}
      {gangwayZPositions.map((gz, i) => (
        <mesh
          key={i}
          position={[0, 0, gz]}
          geometry={gangwayGeom}
          material={materials.rubberGangway}
          castShadow
        />
      ))}
    </group>
  );
}
