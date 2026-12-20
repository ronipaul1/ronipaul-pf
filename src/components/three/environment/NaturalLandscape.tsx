import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createSeededRandom } from "../config/environmentConfig";
import { isPlacementSafe, sampleTerrainHeight } from "./terrainMath";

interface RockSpec {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
}

/**
 * Zone C — Natural landscapes with rocky hillside outcrops, mountain clearing,
 * and distant mountain ridge silhouettes without obstructing the tracking camera.
 */
export function NaturalLandscape() {
  const rockRef = useRef<THREE.InstancedMesh>(null);

  const rocks = useMemo<RockSpec[]>(() => {
    const rand = createSeededRandom(8841);
    const list: RockSpec[] = [];

    for (let i = 0; i < 65; i++) {
      const x = 140 + rand() * 540;
      const z = 480 + rand() * 260;
      if (!isPlacementSafe(x, z, 26, true)) continue;
      const y = sampleTerrainHeight(x, z);
      if (y < 1.5) continue;

      const s = 1.6 + rand() * 3.8;
      list.push({
        x,
        y: y - s * 0.2,
        z,
        sx: s * (0.9 + rand() * 0.5),
        sy: s * (0.55 + rand() * 0.4),
        sz: s * (0.9 + rand() * 0.5),
        rotY: rand() * Math.PI * 2,
      });
    }
    return list;
  }, []);

  const rockGeom = useMemo(() => new THREE.DodecahedronGeometry(1, 1), []);

  useEffect(() => {
    const mesh = rockRef.current;
    if (!mesh || rocks.length === 0) return;
    const dummy = new THREE.Object3D();
    rocks.forEach((r, idx) => {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(0.2, r.rotY, 0.15);
      dummy.scale.set(r.sx, r.sy, r.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [rocks]);

  useEffect(() => {
    return () => {
      rockGeom.dispose();
    };
  }, [rockGeom]);

  return (
    <group name="natural-landscape-zone">
      {rocks.length > 0 && (
        <instancedMesh ref={rockRef} args={[rockGeom, undefined, rocks.length]} castShadow receiveShadow>
          <meshStandardMaterial color="#71767d" roughness={0.92} flatShading />
        </instancedMesh>
      )}
    </group>
  );
}
