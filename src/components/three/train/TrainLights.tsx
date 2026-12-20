import { useMemo } from "react";
import * as THREE from "three";
import type { TrainMaterialSet } from "./TrainMaterials";
import { evaluateDrivingSurfacePoint } from "./TrainGeometry";

interface TrainLightsProps {
  mode: "headlight" | "taillight";
  enabled?: boolean;
  materials: TrainMaterialSet;
}

/**
 * Slanted almond-shaped LED headlight / tail-light pods recessed smoothly
 * along the sculpted cheek shoulders of the aerodynamic nose.
 */
export function TrainLights({
  mode,
  enabled = true,
  materials,
}: TrainLightsProps) {
  const emitterMaterial = useMemo(() => {
    if (!enabled) return materials.darkTrim;
    return mode === "headlight" ? materials.headlightEmitter : materials.taillightEmitter;
  }, [enabled, mode, materials]);

  // Compute exact surface position & tangent orientation on the nose cheek shoulder
  const podTransforms = useMemo(() => {
    return ([-1, 1] as const).map((side) => {
      const zCenter = 10.05;
      const sHalf = 0.36; // Sits along the sculpted cheek ridge flanking the navy hood
      const sFull = 0.5 + side * (sHalf * 0.5);

      const pos = evaluateDrivingSurfacePoint(zCenter, sFull);
      const pFwd = evaluateDrivingSurfacePoint(zCenter + 0.35, sFull);
      const pSide = evaluateDrivingSurfacePoint(zCenter, sFull + side * 0.015);

      const forwardDir = pFwd.clone().sub(pos).normalize();
      const downDir = pSide.clone().sub(pos).normalize();
      const outwardNormal =
        side === 1
          ? forwardDir.clone().cross(downDir).normalize()
          : downDir.clone().cross(forwardDir).normalize();

      // Build right-handed orthonormal basis aligned with cheek surface (det = +1)
      const upAxis = outwardNormal.clone().normalize();
      const zAxis = forwardDir.clone().normalize();
      const rightAxis = upAxis.clone().cross(zAxis).normalize();
      const rotMatrix = new THREE.Matrix4().makeBasis(rightAxis, upAxis, zAxis);
      const euler = new THREE.Euler().setFromRotationMatrix(rotMatrix);

      // Sink pod slightly into surface so bezel wraps cleanly with no floating edge
      pos.addScaledVector(outwardNormal, -0.025);

      return { side, position: pos, rotation: euler };
    });
  }, []);

  return (
    <group>
      {podTransforms.map(({ side, position, rotation }) => (
        <group key={side} position={position} rotation={rotation}>
          {/* Dark anodized almond bezel housing */}
          <mesh scale={[0.92, 0.34, 2.45]} material={materials.doorFrame}>
            <sphereGeometry args={[0.25, 20, 14]} />
          </mesh>

          {/* Outer clear aerodynamic lens cover */}
          <mesh position={[0, 0.022, 0.015]} scale={[0.84, 0.30, 2.3]} material={materials.headlightLens}>
            <sphereGeometry args={[0.24, 20, 14]} />
          </mesh>

          {/* Three bright projector LED optics arranged along the slanted pod */}
          {([-0.18, 0.01, 0.20] as const).map((zOff, idx) => (
            <group key={idx} position={[side * (idx - 1) * 0.024, 0.062, zOff]}>
              {/* Chrome projector reflector bezel */}
              <mesh rotation={[Math.PI * 0.45, 0, 0]} material={materials.wheelSteel}>
                <cylinderGeometry args={[0.056, 0.064, 0.03, 16]} />
              </mesh>
              {/* Glowing LED core */}
              <mesh position={[0, 0.012, 0.01]} rotation={[Math.PI * 0.45, 0, 0]} material={emitterMaterial}>
                <sphereGeometry args={[0.046, 14, 10]} />
              </mesh>
            </group>
          ))}

          {/* Sleek DRL accent signature bar along the lower edge */}
          <mesh
            position={[side * 0.068, 0.048, 0.02]}
            rotation={[0, side * 0.10, 0]}
            material={emitterMaterial}
          >
            <boxGeometry args={[0.02, 0.024, 0.64]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
