import { useMemo } from "react";
import * as THREE from "three";
import {
  AXLE_Y,
  RAIL_HALF_GAUGE,
  WHEEL_RADIUS,
  WHEEL_TREAD_WIDTH,
} from "./trainConstants";
import type { TrainMaterialSet } from "./TrainMaterials";

interface TrainWheelsProps {
  zOffset?: number;
  rotationX?: number;
  materials: TrainMaterialSet;
}

/**
 * Single railway axle with twin flanged steel wheels, brake discs, and hub caps.
 * Positioned so wheel treads rest cleanly on RAIL_TOP_Y at +/- RAIL_HALF_GAUGE.
 */
export function TrainWheels({
  zOffset = 0,
  rotationX = 0,
  materials,
}: TrainWheelsProps) {
  const { treadGeom, flangeGeom, axleGeom, discGeom } = useMemo(() => {
    const tread = new THREE.CylinderGeometry(
      WHEEL_RADIUS,
      WHEEL_RADIUS,
      WHEEL_TREAD_WIDTH,
      24
    );
    tread.rotateZ(Math.PI / 2);

    const flange = new THREE.CylinderGeometry(
      WHEEL_RADIUS + 0.032,
      WHEEL_RADIUS + 0.012,
      0.028,
      24
    );
    flange.rotateZ(Math.PI / 2);

    const axle = new THREE.CylinderGeometry(0.085, 0.085, RAIL_HALF_GAUGE * 2 + 0.34, 14);
    axle.rotateZ(Math.PI / 2);

    const disc = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.68, WHEEL_RADIUS * 0.68, 0.045, 20);
    disc.rotateZ(Math.PI / 2);

    return { treadGeom: tread, flangeGeom: flange, axleGeom: axle, discGeom: disc };
  }, []);

  return (
    <group name="train-wheelset" position={[0, AXLE_Y, zOffset]} rotation={[rotationX, 0, 0]}>
      {/* Central steel axle */}
      <mesh geometry={axleGeom} material={materials.steelBogie} castShadow />

      {/* Left & Right flanged wheels + ventilated brake discs */}
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          <mesh
            position={[side * RAIL_HALF_GAUGE, 0, 0]}
            geometry={treadGeom}
            material={materials.wheelSteel}
            castShadow
            receiveShadow
          />
          <mesh
            position={[side * (RAIL_HALF_GAUGE - WHEEL_TREAD_WIDTH * 0.5 - 0.012), 0, 0]}
            geometry={flangeGeom}
            material={materials.wheelSteel}
          />
          <mesh
            position={[side * (RAIL_HALF_GAUGE - 0.22), 0, 0]}
            geometry={discGeom}
            material={materials.darkTrim}
          />
        </group>
      ))}
    </group>
  );
}
