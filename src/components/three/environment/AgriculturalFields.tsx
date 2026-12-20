import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createSeededRandom } from "../config/environmentConfig";
import { isPlacementSafe, sampleTerrainHeight } from "./terrainMath";

interface PaddyPlot {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  rotY: number;
  color: string;
  flooded: boolean;
}

const PADDY_COLORS = ["#568c32", "#699e3b", "#7aad42", "#4e8034", "#8db446"];

/**
 * Patchwork of Rural Bengal paddy fields with raised earthen bunds and
 * flooded water-shimmering rice paddies flanking the departure corridor.
 */
export function AgriculturalFields() {
  const paddyMeshRef = useRef<THREE.InstancedMesh>(null);
  const waterMeshRef = useRef<THREE.InstancedMesh>(null);
  const bundMeshRef = useRef<THREE.InstancedMesh>(null);

  const { plots, bunds } = useMemo(() => {
    const rand = createSeededRandom(1947);
    const plotList: PaddyPlot[] = [];
    const bundList: Array<{ x: number; y: number; z: number; sx: number; sz: number; rotY: number }> =
      [];

    // Seed paddy clusters across Rural Bengal plains (x in [-180..220], z in [-60..370])
    const clusters = [
      { cx: -65, cz: 55, cols: 4, rows: 4, rot: 0.04 },
      { cx: -80, cz: 195, cols: 4, rows: 5, rot: -0.05 },
      { cx: 48, cz: 105, cols: 3, rows: 4, rot: 0.02 },
      { cx: 52, cz: 225, cols: 4, rows: 4, rot: -0.06 },
      { cx: -45, cz: 325, cols: 3, rows: 3, rot: 0.14 },
    ];

    for (const cl of clusters) {
      const cellW = 19;
      const cellD = 15;
      for (let r = 0; r < cl.rows; r++) {
        for (let c = 0; c < cl.cols; c++) {
          const lx = (c - cl.cols * 0.5 + 0.5) * cellW;
          const lz = (r - cl.rows * 0.5 + 0.5) * cellD;
          const wx = cl.cx + lx * Math.cos(cl.rot) - lz * Math.sin(cl.rot);
          const wz = cl.cz + lx * Math.sin(cl.rot) + lz * Math.cos(cl.rot);

          if (!isPlacementSafe(wx, wz, 22, true)) continue;
          const wy = sampleTerrainHeight(wx, wz);
          if (wy < -0.1 || wy > 1.2) continue;

          const w = cellW - 1.4;
          const d = cellD - 1.4;
          const flooded = rand() > 0.58;

          plotList.push({
            x: wx,
            y: wy + 0.04,
            z: wz,
            w,
            d,
            rotY: cl.rot,
            color: PADDY_COLORS[Math.floor(rand() * PADDY_COLORS.length)],
            flooded,
          });

          // Raised earthen bund border segments (north & east edges)
          bundList.push(
            {
              x: wx + Math.sin(cl.rot) * (d * 0.5 + 0.35),
              y: wy + 0.13,
              z: wz + Math.cos(cl.rot) * (d * 0.5 + 0.35),
              sx: w + 0.8,
              sz: 0.65,
              rotY: cl.rot,
            },
            {
              x: wx + Math.cos(cl.rot) * (w * 0.5 + 0.35),
              y: wy + 0.13,
              z: wz - Math.sin(cl.rot) * (w * 0.5 + 0.35),
              sx: 0.65,
              sz: d + 0.8,
              rotY: cl.rot,
            }
          );
        }
      }
    }

    return { plots: plotList, bunds: bundList };
  }, []);

  const floodedPlots = useMemo(() => plots.filter((p) => p.flooded), [plots]);
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

  useEffect(() => {
    const paddyMesh = paddyMeshRef.current;
    const waterMesh = waterMeshRef.current;
    const bundMesh = bundMeshRef.current;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (paddyMesh) {
      plots.forEach((p, idx) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.w, 0.08, p.d);
        dummy.updateMatrix();
        paddyMesh.setMatrixAt(idx, dummy.matrix);
        color.set(p.color);
        paddyMesh.setColorAt(idx, color);
      });
      paddyMesh.instanceMatrix.needsUpdate = true;
      if (paddyMesh.instanceColor) paddyMesh.instanceColor.needsUpdate = true;
    }

    if (waterMesh) {
      floodedPlots.forEach((p, idx) => {
        dummy.position.set(p.x, p.y + 0.055, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.w * 0.86, 0.02, p.d * 0.84);
        dummy.updateMatrix();
        waterMesh.setMatrixAt(idx, dummy.matrix);
      });
      waterMesh.instanceMatrix.needsUpdate = true;
    }

    if (bundMesh) {
      bunds.forEach((b, idx) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.sx, 0.24, b.sz);
        dummy.updateMatrix();
        bundMesh.setMatrixAt(idx, dummy.matrix);
      });
      bundMesh.instanceMatrix.needsUpdate = true;
    }
  }, [plots, floodedPlots, bunds]);

  useEffect(() => {
    return () => {
      unitBox.dispose();
    };
  }, [unitBox]);

  return (
    <group name="agricultural-fields">
      {plots.length > 0 && (
        <instancedMesh ref={paddyMeshRef} args={[unitBox, undefined, plots.length]} receiveShadow>
          <meshStandardMaterial roughness={0.85} metalness={0.02} />
        </instancedMesh>
      )}

      {floodedPlots.length > 0 && (
        <instancedMesh ref={waterMeshRef} args={[unitBox, undefined, floodedPlots.length]}>
          <meshStandardMaterial
            color="#3e7556"
            roughness={0.44}
            metalness={0.04}
            envMapIntensity={0.3}
          />
        </instancedMesh>
      )}

      {bunds.length > 0 && (
        <instancedMesh ref={bundMeshRef} args={[unitBox, undefined, bunds.length]} receiveShadow>
          <meshStandardMaterial color="#756144" roughness={0.95} />
        </instancedMesh>
      )}
    </group>
  );
}
