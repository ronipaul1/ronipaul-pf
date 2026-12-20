import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  BODY_BOTTOM_Y,
  BODY_TOP_Y,
  DRIVING_FRONT_BOGIE_Z,
  DRIVING_REAR_BOGIE_Z,
} from "./trainConstants";
import {
  createDrivingBodyGeometry,
  createSideSurfacePatchGeometry,
  createWindshieldGeometry,
  evaluateDrivingSurfacePoint,
  evaluateDrivingSurfaceWithNormal,
} from "./TrainGeometry";
import type { TrainMaterialSet } from "./TrainMaterials";
import { Bogie } from "./Bogie";
import { TrainDoors } from "./TrainDoors";
import { TrainLights } from "./TrainLights";
import { CoachWindows } from "./CoachWindows";

interface DrivingCoachProps {
  position?: [number, number, number];
  orientation?: "front" | "rear";
  lightsEnabled?: boolean;
  doorOpenAmount?: number;
  wheelRotation?: number;
  materials: TrainMaterialSet;
}

/**
 * Aerodynamic Shinkansen-style Driving Coach featuring:
 * - Smooth lofted duckbill nose with sculpted cheek shoulders
 * - Flush curved panoramic tinted windshield + twin wipers
 * - Integrated LED headlight / tail-light pods
 * - Un-mirrored curved "RP Developer Express" + Indian tricolor side decals
 * - Flush doors, tinted passenger windows, recessed interior seats, and twin bogies
 */
export function DrivingCoach({
  position = [0, 0, 0],
  orientation = "front",
  lightsEnabled = true,
  doorOpenAmount = 0,
  wheelRotation = 0,
  materials,
}: DrivingCoachProps) {
  const {
    bodyGeom,
    windshieldGeom,
    leftBrandingGeom,
    rightBrandingGeom,
    hvacGeom,
    underbodyGeom,
    wiperArmGeom,
    wiperSpecs,
  } = useMemo(() => {
    const body = createDrivingBodyGeometry();
    const windshield = createWindshieldGeometry(0.012);

    // Branding panel ahead of the forward door, readable left-to-right on both sides
    const leftBranding = createSideSurfacePatchGeometry({
      zStart: -0.5,
      zEnd: 3.35,
      sHalfStart: 0.41,
      sHalfEnd: 0.615,
      side: -1,
      normalOffset: 0.01,
      zSegs: 12,
      sSegs: 8,
      evaluator: evaluateDrivingSurfacePoint,
    });

    const rightBranding = createSideSurfacePatchGeometry({
      zStart: -0.5,
      zEnd: 3.35,
      sHalfStart: 0.41,
      sHalfEnd: 0.615,
      side: 1,
      normalOffset: 0.01,
      zSegs: 12,
      sSegs: 8,
      evaluator: evaluateDrivingSurfacePoint,
    });

    const wiperSpecs = [
      { z0: 9.10, s0: 0.465, z1: 7.95, s1: 0.445 },
      { z0: 9.04, s0: 0.535, z1: 7.90, s1: 0.515 },
    ].map(({ z0, s0, z1, s1 }) => {
      const a = evaluateDrivingSurfaceWithNormal(z0, s0);
      const b = evaluateDrivingSurfaceWithNormal(z1, s1);
      const p0 = a.point.addScaledVector(a.normal, 0.032);
      const p1 = b.point.addScaledVector(b.normal, 0.032);
      const mid = p0.clone().add(p1).multiplyScalar(0.5);
      const dir = p1.clone().sub(p0);
      const len = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        dir.normalize()
      );
      return { mid, len, quat };
    });

    const hvac = new THREE.BoxGeometry(1.52, 0.17, 3.2);
    const underbody = new THREE.BoxGeometry(2.12, 0.34, 6.2);
    const wiperArm = new THREE.BoxGeometry(0.034, 0.026, 1.0);

    return {
      bodyGeom: body,
      windshieldGeom: windshield,
      leftBrandingGeom: leftBranding,
      rightBrandingGeom: rightBranding,
      hvacGeom: hvac,
      underbodyGeom: underbody,
      wiperArmGeom: wiperArm,
      wiperSpecs,
    };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeom.dispose();
      windshieldGeom.dispose();
      leftBrandingGeom.dispose();
      rightBrandingGeom.dispose();
      hvacGeom.dispose();
      underbodyGeom.dispose();
      wiperArmGeom.dispose();
    };
  }, [
    bodyGeom,
    windshieldGeom,
    leftBrandingGeom,
    rightBrandingGeom,
    hvacGeom,
    underbodyGeom,
    wiperArmGeom,
  ]);

  const rotationY = orientation === "rear" ? Math.PI : 0;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main lofted aerodynamic body & nose */}
      <mesh
        geometry={bodyGeom}
        material={materials.drivingBody}
        castShadow
        receiveShadow
      />

      {/* Flush curved panoramic dark-tinted windshield */}
      <mesh geometry={windshieldGeom} material={materials.windshieldGlass} />

      {/* Twin windshield wipers resting flush on exterior glass surface */}
      {wiperSpecs.map((w, idx) => (
        <mesh
          key={idx}
          position={w.mid}
          quaternion={w.quat}
          scale={[1, 1, w.len]}
          geometry={wiperArmGeom}
          material={materials.steelBogie}
        />
      ))}

      {/* Almond LED headlight (front) or red tail-light (rear) pods */}
      <TrainLights
        mode={orientation === "front" ? "headlight" : "taillight"}
        enabled={lightsEnabled}
        materials={materials}
      />

      {/* Left & Right un-mirrored "RP Developer Express" + Indian tricolor branding */}
      <mesh geometry={leftBrandingGeom} material={materials.brandingDecal} />
      <mesh geometry={rightBrandingGeom} material={materials.brandingDecal} />

      {/* Forward boarding door (behind branding) + rear vestibule door */}
      <TrainDoors
        zPositions={[-1.65, -10.35]}
        openAmount={doorOpenAmount}
        variant="driving"
        materials={materials}
      />

      {/* Passenger cabin window ribbon + interior seats */}
      <CoachWindows
        zStart={-9.35}
        zEnd={-2.65}
        windowCount={5}
        variant="driving"
        materials={materials}
      />

      {/* Roof HVAC fairing */}
      <mesh
        position={[0, BODY_TOP_Y + 0.05, -5.8]}
        geometry={hvacGeom}
        material={materials.doorPanel}
        castShadow
      />

      {/* Underbody equipment bay */}
      <mesh
        position={[0, BODY_BOTTOM_Y - 0.14, -2.5]}
        geometry={underbodyGeom}
        material={materials.darkTrim}
        castShadow
      />

      {/* Front & Rear twin-axle bogies */}
      <Bogie zPosition={DRIVING_FRONT_BOGIE_Z} wheelRotation={wheelRotation} materials={materials} />
      <Bogie zPosition={DRIVING_REAR_BOGIE_Z} wheelRotation={wheelRotation} materials={materials} />
    </group>
  );
}
