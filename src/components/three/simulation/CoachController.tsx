import { forwardRef, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import { DrivingCoach } from "../train/DrivingCoach";
import { PassengerCoach } from "../train/PassengerCoach";
import type { TrainMaterialSet } from "../train/TrainMaterials";

export interface CoachControllerProps {
  index: number;
  coachCount: number;
  lightsEnabled: boolean;
  doorOpenAmount: number;
  materials: TrainMaterialSet;
}

/**
 * Independent coach wrapper exposing its root THREE.Group ref so the simulation loop
 * can position and orient every coach independently along the railway spline.
 */
export const CoachController = forwardRef<THREE.Group, CoachControllerProps>(
  function CoachController(
    { index, coachCount, lightsEnabled, doorOpenAmount, materials },
    forwardedRef
  ) {
    const localRef = useRef<THREE.Group>(null);
    useImperativeHandle(forwardedRef, () => localRef.current as THREE.Group, []);

    const isFront = index === 0;
    const isRear = index === coachCount - 1;

    return (
      <group ref={localRef} name={`sim-coach-${index}`}>
        {isFront ? (
          <DrivingCoach
            orientation="front"
            lightsEnabled={lightsEnabled}
            doorOpenAmount={doorOpenAmount}
            materials={materials}
          />
        ) : isRear ? (
          <DrivingCoach
            orientation="rear"
            lightsEnabled={lightsEnabled}
            doorOpenAmount={doorOpenAmount}
            materials={materials}
          />
        ) : (
          <PassengerCoach
            hasPantograph={index === 1 || index === coachCount - 2}
            doorOpenAmount={doorOpenAmount}
            materials={materials}
          />
        )}
      </group>
    );
  }
);
