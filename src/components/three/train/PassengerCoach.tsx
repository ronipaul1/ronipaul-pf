import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  BODY_BOTTOM_Y,
  BODY_TOP_Y,
  PASSENGER_BOGIE_Z,
  PASSENGER_COACH_LENGTH,
} from "./trainConstants";
import { createPassengerBodyGeometry } from "./TrainGeometry";
import type { TrainMaterialSet } from "./TrainMaterials";
import { Bogie } from "./Bogie";
import { TrainDoors } from "./TrainDoors";
import { CoachWindows } from "./CoachWindows";

interface PassengerCoachProps {
  position?: [number, number, number];
  /** Show roof pantograph & high-voltage insulator assembly */
  hasPantograph?: boolean;
  doorOpenAmount?: number;
  wheelRotation?: number;
  materials: TrainMaterialSet;
}

/**
 * Intermediate Shinkansen-style passenger coach with smooth lofted hull,
 * continuous panoramic windows, flush sliding doors, roof HVAC fairings,
 * optional pantograph, underbody equipment bays, and twin bogies.
 */
export function PassengerCoach({
  position = [0, 0, 0],
  hasPantograph = false,
  doorOpenAmount = 0,
  wheelRotation = 0,
  materials,
}: PassengerCoachProps) {
  const { bodyGeom, hvacGeom, underbodyGeom, pantoBaseGeom, pantoArmGeom } = useMemo(() => {
    const body = createPassengerBodyGeometry();
    const hvac = new THREE.BoxGeometry(1.56, 0.18, 3.6);
    const underbody = new THREE.BoxGeometry(2.15, 0.34, 9.2);
    const pantoBase = new THREE.BoxGeometry(1.18, 0.10, 1.45);
    const pantoArm = new THREE.BoxGeometry(0.06, 0.56, 0.06);

    return {
      bodyGeom: body,
      hvacGeom: hvac,
      underbodyGeom: underbody,
      pantoBaseGeom: pantoBase,
      pantoArmGeom: pantoArm,
    };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeom.dispose();
      hvacGeom.dispose();
      underbodyGeom.dispose();
      pantoBaseGeom.dispose();
      pantoArmGeom.dispose();
    };
  }, [bodyGeom, hvacGeom, underbodyGeom, pantoBaseGeom, pantoArmGeom]);

  const halfLen = PASSENGER_COACH_LENGTH / 2;

  return (
    <group position={position}>
      {/* Main lofted pearl-white body shell with navy & teal side stripes */}
      <mesh
        geometry={bodyGeom}
        material={materials.passengerBody}
        castShadow
        receiveShadow
      />

      {/* Flush automatic sliding doors at both vestibule ends */}
      <TrainDoors
        zPositions={[-halfLen + 1.85, halfLen - 1.85]}
        openAmount={doorOpenAmount}
        variant="passenger"
        materials={materials}
      />

      {/* Continuous tinted window ribbon with interior seats & mullions */}
      <CoachWindows
        zStart={-halfLen + 2.8}
        zEnd={halfLen - 2.8}
        windowCount={12}
        variant="passenger"
        materials={materials}
      />

      {/* Sleek low-profile roof HVAC fairings */}
      {([-5.2, 5.2] as const).map((zPos) => (
        <mesh
          key={zPos}
          position={[0, BODY_TOP_Y + 0.05, zPos]}
          geometry={hvacGeom}
          material={materials.doorPanel}
          castShadow
        />
      ))}

      {/* Optional folded high-speed single-arm pantograph */}
      {hasPantograph && (
        <group position={[0, BODY_TOP_Y + 0.04, 0]}>
          <mesh geometry={pantoBaseGeom} material={materials.darkTrim} />
          <mesh
            position={[0, 0.24, -0.15]}
            rotation={[1.15, 0, 0]}
            geometry={pantoArmGeom}
            material={materials.steelBogie}
          />
          <mesh
            position={[0, 0.36, 0.16]}
            rotation={[-1.08, 0, 0]}
            geometry={pantoArmGeom}
            material={materials.steelBogie}
          />
          {/* Contact collector bow */}
          <mesh position={[0, 0.52, -0.08]} material={materials.wheelSteel}>
            <boxGeometry args={[1.28, 0.04, 0.14]} />
          </mesh>
        </group>
      )}

      {/* Underbody traction transformer & equipment bay between bogies */}
      <mesh
        position={[0, BODY_BOTTOM_Y - 0.14, 0]}
        geometry={underbodyGeom}
        material={materials.darkTrim}
        castShadow
      />

      {/* Front & Rear twin-axle bogies */}
      <Bogie zPosition={PASSENGER_BOGIE_Z} wheelRotation={wheelRotation} materials={materials} />
      <Bogie zPosition={-PASSENGER_BOGIE_Z} wheelRotation={wheelRotation} materials={materials} />
    </group>
  );
}
