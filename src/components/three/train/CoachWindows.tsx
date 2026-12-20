import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  createSideSurfacePatchGeometry,
  evaluateDrivingSurfacePoint,
  evaluatePassengerSurfacePoint,
} from "./TrainGeometry";
import type { TrainMaterialSet } from "./TrainMaterials";

interface CoachWindowsProps {
  zStart: number;
  zEnd: number;
  windowCount: number;
  variant?: "driving" | "passenger";
  materials: TrainMaterialSet;
}

/**
 * Renders the continuous tinted panoramic window strip, recessed cabin interior
 * with instanced passenger seats and warm ceiling light, and crisp window mullions.
 */
export function CoachWindows({
  zStart,
  zEnd,
  windowCount,
  variant = "passenger",
  materials,
}: CoachWindowsProps) {
  const seatMeshRef = useRef<THREE.InstancedMesh>(null);
  const evaluator =
    variant === "driving" ? evaluateDrivingSurfacePoint : evaluatePassengerSurfacePoint;

  const length = zEnd - zStart;
  const zMid = (zStart + zEnd) * 0.5;
  const step = length / windowCount;

  const { leftGlass, rightGlass, leftBacking, rightBacking, mullionGeoms, seatGeom, glowGeom } =
    useMemo(() => {
      const sTop = 0.44;
      const sBot = 0.605;

      const lGlass = createSideSurfacePatchGeometry({
        zStart,
        zEnd,
        sHalfStart: sTop,
        sHalfEnd: sBot,
        side: -1,
        normalOffset: 0.012,
        zSegs: 8,
        sSegs: 4,
        evaluator,
      });

      const rGlass = createSideSurfacePatchGeometry({
        zStart,
        zEnd,
        sHalfStart: sTop,
        sHalfEnd: sBot,
        side: 1,
        normalOffset: 0.012,
        zSegs: 8,
        sSegs: 4,
        evaluator,
      });

      // Recessed dark interior wall slightly inside the window ribbon
      const lBack = createSideSurfacePatchGeometry({
        zStart,
        zEnd,
        sHalfStart: sTop - 0.01,
        sHalfEnd: sBot + 0.01,
        side: -1,
        normalOffset: -0.045,
        zSegs: 4,
        sSegs: 4,
        evaluator,
      });

      const rBack = createSideSurfacePatchGeometry({
        zStart,
        zEnd,
        sHalfStart: sTop - 0.01,
        sHalfEnd: sBot + 0.01,
        side: 1,
        normalOffset: -0.045,
        zSegs: 4,
        sSegs: 4,
        evaluator,
      });

      // Narrow window pillar mullions along the ribbon
      const mullionW = 0.14;
      const mullions: THREE.BufferGeometry[] = [];
      for (let i = 0; i <= windowCount; i++) {
        const zM = zStart + i * step;
        const mStart = Math.max(zStart, zM - mullionW * 0.5);
        const mEnd = Math.min(zEnd, zM + mullionW * 0.5);
        if (mEnd - mStart < 0.03) continue;
        for (const side of [-1, 1] as const) {
          mullions.push(
            createSideSurfacePatchGeometry({
              zStart: mStart,
              zEnd: mEnd,
              sHalfStart: sTop - 0.004,
              sHalfEnd: sBot + 0.004,
              side,
              normalOffset: 0.017,
              zSegs: 1,
              sSegs: 3,
              evaluator,
            })
          );
        }
      }

      // Top & bottom window trim bezels
      for (const side of [-1, 1] as const) {
        mullions.push(
          createSideSurfacePatchGeometry({
            zStart,
            zEnd,
            sHalfStart: sTop - 0.008,
            sHalfEnd: sTop + 0.006,
            side,
            normalOffset: 0.016,
            zSegs: 4,
            sSegs: 1,
            evaluator,
          }),
          createSideSurfacePatchGeometry({
            zStart,
            zEnd,
            sHalfStart: sBot - 0.006,
            sHalfEnd: sBot + 0.008,
            side,
            normalOffset: 0.016,
            zSegs: 4,
            sSegs: 1,
            evaluator,
          })
        );
      }

      // Stylized seat silhouette visible subtly through tinted glass
      const seat = new THREE.BoxGeometry(0.46, 0.56, 0.24);
      // Warm interior ceiling strip
      const glow = new THREE.BoxGeometry(0.32, 0.06, Math.max(0.5, length - 0.6));

      return {
        leftGlass: lGlass,
        rightGlass: rGlass,
        leftBacking: lBack,
        rightBacking: rBack,
        mullionGeoms: mullions,
        seatGeom: seat,
        glowGeom: glow,
      };
    }, [zStart, zEnd, windowCount, step, length, evaluator]);

  useEffect(() => {
    const mesh = seatMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < windowCount; i++) {
      const zPos = zStart + (i + 0.5) * step;
      for (const side of [-1, 1] as const) {
        dummy.position.set(side * 1.12, 2.34, zPos);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [windowCount, zStart, step]);

  useEffect(() => {
    return () => {
      leftGlass.dispose();
      rightGlass.dispose();
      leftBacking.dispose();
      rightBacking.dispose();
      mullionGeoms.forEach((g) => g.dispose());
      seatGeom.dispose();
      glowGeom.dispose();
    };
  }, [leftGlass, rightGlass, leftBacking, rightBacking, mullionGeoms, seatGeom, glowGeom]);

  return (
    <group>
      {/* Subtle warm interior light bars visible through tinted windows */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={side}
          position={[side * 1.15, 2.74, zMid]}
          geometry={glowGeom}
          material={materials.interiorGlow}
        />
      ))}

      {/* Instanced interior passenger seats */}
      <instancedMesh
        ref={seatMeshRef}
        args={[seatGeom, materials.interiorSeat, windowCount * 2]}
      />

      {/* Dark recessed cabin backing */}
      <mesh geometry={leftBacking} material={materials.doorFrame} />
      <mesh geometry={rightBacking} material={materials.doorFrame} />

      {/* Tinted panoramic window glass */}
      <mesh geometry={leftGlass} material={materials.windowGlass} />
      <mesh geometry={rightGlass} material={materials.windowGlass} />

      {/* Window dividers & bezels */}
      {mullionGeoms.map((geom, i) => (
        <mesh key={i} geometry={geom} material={materials.doorFrame} />
      ))}
    </group>
  );
}
