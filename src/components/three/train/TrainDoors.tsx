import { useEffect, useMemo } from "react";
import type { TrainMaterialSet } from "./TrainMaterials";
import {
  createSideSurfacePatchGeometry,
  evaluateDrivingSurfacePoint,
  evaluatePassengerSurfacePoint,
} from "./TrainGeometry";

interface TrainDoorsProps {
  zPositions: number[];
  /** Open factor 0 (closed) to 1 (slid open along body) for Phase 3 animation readiness */
  openAmount?: number;
  variant?: "driving" | "passenger";
  materials: TrainMaterialSet;
}

/**
 * Flush curved automatic sliding doors conforming exactly to the coach cross-section.
 * Includes dark rubber perimeter gasket, flush pearl-white door leaf, and tall vertical safety window.
 */
export function TrainDoors({
  zPositions,
  openAmount = 0,
  variant = "passenger",
  materials,
}: TrainDoorsProps) {
  const evaluator =
    variant === "driving" ? evaluateDrivingSurfacePoint : evaluatePassengerSurfacePoint;

  const doorWidth = 1.06;
  const slideOffset = Math.max(0, Math.min(1, openAmount)) * 0.92;

  const geometries = useMemo(() => {
    const items: Array<{
      id: string;
      z: number;
      side: 1 | -1;
      frameGeom: ReturnType<typeof createSideSurfacePatchGeometry>;
      leafGeom: ReturnType<typeof createSideSurfacePatchGeometry>;
      glassGeom: ReturnType<typeof createSideSurfacePatchGeometry>;
    }> = [];

    for (const zCenter of zPositions) {
      for (const side of [-1, 1] as const) {
        const frameGeom = createSideSurfacePatchGeometry({
          zStart: zCenter - doorWidth * 0.515,
          zEnd: zCenter + doorWidth * 0.515,
          sHalfStart: 0.424,
          sHalfEnd: 0.766,
          side,
          normalOffset: 0.008,
          zSegs: 4,
          sSegs: 8,
          evaluator,
        });

        const leafGeom = createSideSurfacePatchGeometry({
          zStart: zCenter - doorWidth * 0.49,
          zEnd: zCenter + doorWidth * 0.49,
          sHalfStart: 0.432,
          sHalfEnd: 0.76,
          side,
          normalOffset: 0.015,
          zSegs: 4,
          sSegs: 8,
          evaluator,
        });

        const glassGeom = createSideSurfacePatchGeometry({
          zStart: zCenter - doorWidth * 0.21,
          zEnd: zCenter + doorWidth * 0.21,
          sHalfStart: 0.46,
          sHalfEnd: 0.61,
          side,
          normalOffset: 0.021,
          zSegs: 4,
          sSegs: 4,
          evaluator,
        });

        items.push({
          id: `${zCenter}-${side}`,
          z: zCenter,
          side,
          frameGeom,
          leafGeom,
          glassGeom,
        });
      }
    }
    return items;
  }, [zPositions, evaluator]);

  useEffect(() => {
    return () => {
      for (const item of geometries) {
        item.frameGeom.dispose();
        item.leafGeom.dispose();
        item.glassGeom.dispose();
      }
    };
  }, [geometries]);

  return (
    <group>
      {geometries.map((door) => (
        <group key={door.id}>
          <mesh geometry={door.frameGeom} material={materials.doorFrame} />
          <group position={[0, 0, -slideOffset]}>
            <mesh geometry={door.leafGeom} material={materials.doorPanel} />
            <mesh geometry={door.glassGeom} material={materials.windowGlass} />
          </group>
        </group>
      ))}
    </group>
  );
}
