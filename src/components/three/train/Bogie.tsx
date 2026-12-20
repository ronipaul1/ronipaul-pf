import { useMemo } from "react";
import * as THREE from "three";
import {
  AXLE_Y,
  BOGIE_WHEELBASE,
  RAIL_HALF_GAUGE,
} from "./trainConstants";
import type { TrainMaterialSet } from "./TrainMaterials";
import { TrainWheels } from "./TrainWheels";

interface BogieProps {
  zPosition: number;
  wheelRotation?: number;
  materials: TrainMaterialSet;
}

/**
 * High-speed Shinkansen-style twin-axle bogie with sideframes, primary coil springs,
 * axle boxes, yaw dampers, and central bolster.
 */
export function Bogie({ zPosition, wheelRotation = 0, materials }: BogieProps) {
  const halfBase = BOGIE_WHEELBASE / 2;
  const frameX = RAIL_HALF_GAUGE + 0.21;

  const { sideBeamGeom, crossBeamGeom, springGeom, damperGeom, axleBoxGeom } = useMemo(() => {
    const sideBeam = new THREE.BoxGeometry(0.14, 0.22, BOGIE_WHEELBASE + 0.72);
    const crossBeam = new THREE.BoxGeometry(frameX * 2 + 0.14, 0.24, 0.42);
    const spring = new THREE.CylinderGeometry(0.085, 0.085, 0.24, 12);
    const damper = new THREE.CylinderGeometry(0.04, 0.04, 0.55, 10);
    damper.rotateX(Math.PI / 2);
    const axleBox = new THREE.BoxGeometry(0.18, 0.22, 0.26);

    return {
      sideBeamGeom: sideBeam,
      crossBeamGeom: crossBeam,
      springGeom: spring,
      damperGeom: damper,
      axleBoxGeom: axleBox,
    };
  }, [frameX]);

  return (
    <group position={[0, 0, zPosition]}>
      {/* Twin wheelsets */}
      <TrainWheels zOffset={halfBase} rotationX={wheelRotation} materials={materials} />
      <TrainWheels zOffset={-halfBase} rotationX={wheelRotation} materials={materials} />

      {/* Central bolster beam */}
      <mesh
        position={[0, AXLE_Y + 0.16, 0]}
        geometry={crossBeamGeom}
        material={materials.steelBogie}
        castShadow
      />

      {/* Left & Right bogie sideframes, axle boxes, coil springs & yaw dampers */}
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          <mesh
            position={[side * frameX, AXLE_Y + 0.14, 0]}
            geometry={sideBeamGeom}
            material={materials.steelBogie}
            castShadow
          />

          {/* Longitudinal yaw damper */}
          <mesh
            position={[side * (frameX + 0.09), AXLE_Y + 0.16, 0]}
            geometry={damperGeom}
            material={materials.darkTrim}
          />

          {/* Axle boxes + primary springs at front & rear wheelsets */}
          {([-1, 1] as const).map((end) => (
            <group key={end} position={[side * frameX, AXLE_Y, end * halfBase]}>
              <mesh geometry={axleBoxGeom} material={materials.darkTrim} />
              <mesh
                position={[0, 0.16, 0]}
                geometry={springGeom}
                material={materials.darkTrim}
              />
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
