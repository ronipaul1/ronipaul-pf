import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createSeededRandom } from "../config/environmentConfig";
import { isPlacementSafe, queryNearestTrack, sampleTerrainHeight } from "./terrainMath";

interface TreeInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  tiltX: number;
  color: string;
}

const BROADLEAF_GREENS = ["#2e6a2e", "#3d7c36", "#4b8b3c", "#35612c", "#5d933d"];
const GULMOHAR_COLORS = ["#d94e28", "#e56a2c"];
const PALM_COLORS = ["#3a7c34", "#4b8e3d", "#2e6b2c"];
const SHRUB_COLORS = ["#3e7a34", "#4e8b3c", "#629c44"];

function attachWindSway(material: THREE.MeshStandardMaterial, windTimeUniform: { value: number }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTimeUniform;
    shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      float swayFactor = max(0.0, transformed.y + 0.5);
      float instSeed = instanceMatrix[3][0] * 0.13 + instanceMatrix[3][2] * 0.17;
      transformed.x += sin(uWindTime * 1.35 + instSeed) * 0.08 * swayFactor;
      transformed.z += cos(uWindTime * 1.1 + instSeed * 1.3) * 0.06 * swayFactor;
      `
    );
  };
}

function normalizePart(geom: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIndexed = geom.index ? geom.toNonIndexed() : geom;
  if (nonIndexed !== geom) geom.dispose();
  if (nonIndexed.hasAttribute("uv")) nonIndexed.deleteAttribute("uv");
  if (!nonIndexed.hasAttribute("normal")) nonIndexed.computeVertexNormals();
  return nonIndexed;
}

function mergeNormalized(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map(normalizePart);
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((p) => p.dispose());
  return merged ?? new THREE.IcosahedronGeometry(1, 1);
}

function createCurvedPalmTrunkGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.18, 2.2, 0.08),
    new THREE.Vector3(0.45, 4.8, 0.18),
    new THREE.Vector3(0.65, 7.1, 0.24),
  ]);
  return new THREE.TubeGeometry(curve, 8, 0.2, 7, false);
}

function createBotanicalPalmCrownGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const frondCount = 8;

  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2;
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(angle) * 1.15, 0.45, Math.sin(angle) * 1.15),
      new THREE.Vector3(Math.cos(angle) * 2.35, 0.1, Math.sin(angle) * 2.35),
      new THREE.Vector3(Math.cos(angle) * 3.15, -0.85, Math.sin(angle) * 3.15),
    ]);
    parts.push(new THREE.TubeGeometry(archCurve, 6, 0.08, 4, false));

    const blade = new THREE.BoxGeometry(0.68, 0.06, 2.55);
    blade.translate(0, 0.02, 1.4);
    blade.rotateX(0.28);
    blade.rotateY(-angle + Math.PI * 0.5);
    parts.push(blade);
  }

  parts.push(new THREE.IcosahedronGeometry(0.48, 1));
  return mergeNormalized(parts);
}

function createBroadleafCrownGeometry(): THREE.BufferGeometry {
  const lobes: Array<[number, number, number, number, number, number]> = [
    [0, 0.1, 0, 1.65, 1.35, 1.6],
    [1.05, -0.15, 0.65, 1.25, 1.05, 1.2],
    [-1.05, -0.05, 0.55, 1.3, 1.1, 1.25],
    [0.2, 0.65, -0.95, 1.3, 1.15, 1.25],
    [-0.45, 0.95, 0.2, 1.15, 1.0, 1.15],
  ];
  const parts = lobes.map(([x, y, z, sx, sy, sz]) => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    return g;
  });
  return mergeNormalized(parts);
}

function createBroadleafTrunkGeometry(): THREE.BufferGeometry {
  const main = new THREE.CylinderGeometry(0.2, 0.36, 3.4, 7);
  main.translate(0, 1.7, 0);
  const b1 = new THREE.CylinderGeometry(0.11, 0.18, 1.8, 5);
  b1.rotateZ(0.48);
  b1.translate(-0.55, 3.0, 0.15);
  const b2 = new THREE.CylinderGeometry(0.1, 0.17, 1.6, 5);
  b2.rotateZ(-0.42);
  b2.rotateY(0.8);
  b2.translate(0.48, 2.9, -0.2);

  return mergeNormalized([main, b1, b2]);
}

function createBanyanTrunkGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const main = new THREE.CylinderGeometry(0.72, 1.3, 4.0, 8);
  main.translate(0, 2.0, 0);
  parts.push(main);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const r = 2.0 + (i % 2) * 0.65;
    const root = new THREE.CylinderGeometry(0.08, 0.14, 4.2, 5);
    root.translate(Math.cos(a) * r, 2.1, Math.sin(a) * r);
    parts.push(root);
  }

  return mergeNormalized(parts);
}

function createBanyanCrownGeometry(): THREE.BufferGeometry {
  const lobes: Array<[number, number, number, number, number, number]> = [
    [0, 0.4, 0, 3.8, 2.1, 3.8],
    [2.6, -0.2, 1.4, 2.4, 1.6, 2.4],
    [-2.7, -0.1, 1.1, 2.5, 1.65, 2.4],
    [1.1, -0.1, -2.5, 2.4, 1.6, 2.5],
    [-1.4, 0.1, -2.3, 2.3, 1.6, 2.3],
    [0.2, 1.45, 0.3, 2.6, 1.6, 2.6],
  ];
  const parts = lobes.map(([x, y, z, sx, sy, sz]) => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    return g;
  });
  return mergeNormalized(parts);
}

function createBananaPlantGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const stem = new THREE.CylinderGeometry(0.14, 0.22, 1.4, 6);
  stem.translate(0, 0.7, 0);
  parts.push(stem);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.2;
    const leaf = new THREE.BoxGeometry(0.55, 0.04, 1.85);
    leaf.translate(0, 0, 0.95);
    leaf.rotateX(-0.42 + (i % 2) * 0.15);
    leaf.rotateY(angle);
    leaf.translate(0, 1.35, 0);
    parts.push(leaf);
  }

  return mergeNormalized(parts);
}

/**
 * Reusable instanced Indian vegetation system with merged botanical crowns
 * and subtle GPU vertex wind sway.
 */
export function Vegetation() {
  const windTimeUniform = useMemo(() => ({ value: 0 }), []);

  const palmTrunkRef = useRef<THREE.InstancedMesh>(null);
  const palmCrownRef = useRef<THREE.InstancedMesh>(null);
  const broadTrunkRef = useRef<THREE.InstancedMesh>(null);
  const broadCrownRef = useRef<THREE.InstancedMesh>(null);
  const banyanTrunkRef = useRef<THREE.InstancedMesh>(null);
  const banyanCrownRef = useRef<THREE.InstancedMesh>(null);
  const bananaRef = useRef<THREE.InstancedMesh>(null);
  const shrubRef = useRef<THREE.InstancedMesh>(null);

  const { palms, broadleafs, banyans, bananas, shrubs } = useMemo(() => {
    const rand = createSeededRandom(7753);
    const palmList: TreeInstance[] = [];
    const broadList: TreeInstance[] = [];
    const banyanList: TreeInstance[] = [];
    const bananaList: TreeInstance[] = [];
    const shrubList: TreeInstance[] = [];

    // Hero sacred Banyan near the Bengal river ghat
    const ghatY = sampleTerrainHeight(58, 408);
    banyanList.push({
      x: 58,
      y: ghatY,
      z: 408,
      scale: 1.5,
      rotY: 0.4,
      tiltX: 0,
      color: "#2b5e29",
    });

    for (let i = 0; i < 820; i++) {
      const x = -185 + rand() * 1240;
      const z = -150 + rand() * 880;
      if (!isPlacementSafe(x, z, 11.0, false)) continue;

      const y = sampleTerrainHeight(x, z);
      if (y < -0.15) continue;

      const track = queryNearestTrack(x, z);
      const d = track.distanceAlongRoute;
      const trackDist = Math.sqrt(track.distSq);

      if (d > 860 && trackDist > 16 && trackDist < 62 && rand() > 0.32) continue;

      const r = rand();
      if (d < 620 && r < 0.3) {
        palmList.push({
          x,
          y,
          z,
          scale: 0.85 + rand() * 0.55,
          rotY: rand() * Math.PI * 2,
          tiltX: (rand() - 0.5) * 0.14,
          color: PALM_COLORS[Math.floor(rand() * PALM_COLORS.length)],
        });
      } else if (d < 460 && r < 0.43) {
        bananaList.push({
          x,
          y,
          z,
          scale: 0.85 + rand() * 0.45,
          rotY: rand() * Math.PI * 2,
          tiltX: 0,
          color: "#5fa336",
        });
      } else if (r < 0.62) {
        shrubList.push({
          x,
          y,
          z,
          scale: 0.75 + rand() * 0.85,
          rotY: rand() * Math.PI * 2,
          tiltX: 0,
          color: SHRUB_COLORS[Math.floor(rand() * SHRUB_COLORS.length)],
        });
      } else if (r > 0.94 && d < 880) {
        banyanList.push({
          x,
          y,
          z,
          scale: 0.95 + rand() * 0.45,
          rotY: rand() * Math.PI * 2,
          tiltX: 0,
          color: "#2c612a",
        });
      } else {
        const isFlowering = rand() > 0.86;
        broadList.push({
          x,
          y,
          z,
          scale: 0.82 + rand() * 0.68,
          rotY: rand() * Math.PI * 2,
          tiltX: (rand() - 0.5) * 0.06,
          color: isFlowering
            ? GULMOHAR_COLORS[Math.floor(rand() * GULMOHAR_COLORS.length)]
            : BROADLEAF_GREENS[Math.floor(rand() * BROADLEAF_GREENS.length)],
        });
      }
    }

    // Scenic corridor avenue vegetation along the Innovation & Return Oval (Stations 04..08 + loop back to 01)
    for (let i = 0; i < 320; i++) {
      const x = -920 + rand() * 2140;
      const z = -920 + rand() * 880;
      if (!isPlacementSafe(x, z, 15.5, false)) continue;

      const track = queryNearestTrack(x, z);
      const trackDist = Math.sqrt(track.distSq);
      // Keep station courtyards on +right side clear
      if (track.signedLateral > 0 && trackDist < 74) continue;

      const y = sampleTerrainHeight(x, z);
      const r = rand();
      if (r < 0.28) {
        palmList.push({
          x,
          y,
          z,
          scale: 0.85 + rand() * 0.5,
          rotY: rand() * Math.PI * 2,
          tiltX: (rand() - 0.5) * 0.12,
          color: PALM_COLORS[Math.floor(rand() * PALM_COLORS.length)],
        });
      } else if (r < 0.5) {
        shrubList.push({
          x,
          y,
          z,
          scale: 0.8 + rand() * 0.75,
          rotY: rand() * Math.PI * 2,
          tiltX: 0,
          color: SHRUB_COLORS[Math.floor(rand() * SHRUB_COLORS.length)],
        });
      } else {
        const isFlowering = rand() > 0.82;
        broadList.push({
          x,
          y,
          z,
          scale: 0.85 + rand() * 0.65,
          rotY: rand() * Math.PI * 2,
          tiltX: (rand() - 0.5) * 0.06,
          color: isFlowering
            ? GULMOHAR_COLORS[Math.floor(rand() * GULMOHAR_COLORS.length)]
            : BROADLEAF_GREENS[Math.floor(rand() * BROADLEAF_GREENS.length)],
        });
      }
    }

    return {
      palms: palmList,
      broadleafs: broadList,
      banyans: banyanList,
      bananas: bananaList,
      shrubs: shrubList,
    };
  }, []);

  const geometries = useMemo(() => {
    const palmTrunk = createCurvedPalmTrunkGeometry();
    const palmCrown = createBotanicalPalmCrownGeometry();
    const broadTrunk = createBroadleafTrunkGeometry();
    const broadCrown = createBroadleafCrownGeometry();
    const banyanTrunk = createBanyanTrunkGeometry();
    const banyanCrown = createBanyanCrownGeometry();
    const bananaPlant = createBananaPlantGeometry();
    const shrubGeom = new THREE.IcosahedronGeometry(0.9, 1);
    shrubGeom.scale(1.25, 0.68, 1.15);
    shrubGeom.translate(0, 0.42, 0);

    return {
      palmTrunk,
      palmCrown,
      broadTrunk,
      broadCrown,
      banyanTrunk,
      banyanCrown,
      bananaPlant,
      shrubGeom,
    };
  }, []);

  const foliageMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0.02 });
    attachWindSway(mat, windTimeUniform);
    return mat;
  }, [windTimeUniform]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (palmTrunkRef.current && palmCrownRef.current) {
      palms.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.tiltX, p.rotY, p.tiltX * 0.4);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        palmTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        // Attach crown accurately at curved trunk tip (0.65, 7.1, 0.24) rotated by rotY
        const tipLocal = new THREE.Vector3(0.65, 7.05, 0.24)
          .multiplyScalar(p.scale)
          .applyEuler(new THREE.Euler(p.tiltX, p.rotY, p.tiltX * 0.4));
        dummy.position.set(p.x + tipLocal.x, p.y + tipLocal.y, p.z + tipLocal.z);
        dummy.rotation.set(p.tiltX, p.rotY, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        palmCrownRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(p.color);
        palmCrownRef.current!.setColorAt(i, color);
      });
      palmTrunkRef.current.instanceMatrix.needsUpdate = true;
      palmCrownRef.current.instanceMatrix.needsUpdate = true;
      if (palmCrownRef.current.instanceColor) palmCrownRef.current.instanceColor.needsUpdate = true;
    }

    if (broadTrunkRef.current && broadCrownRef.current) {
      broadleafs.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(b.tiltX, b.rotY, 0);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        broadTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(b.x, b.y + 4.1 * b.scale, b.z);
        dummy.rotation.set(b.tiltX, b.rotY, 0);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        broadCrownRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(b.color);
        broadCrownRef.current!.setColorAt(i, color);
      });
      broadTrunkRef.current.instanceMatrix.needsUpdate = true;
      broadCrownRef.current.instanceMatrix.needsUpdate = true;
      if (broadCrownRef.current.instanceColor) broadCrownRef.current.instanceColor.needsUpdate = true;
    }

    if (banyanTrunkRef.current && banyanCrownRef.current) {
      banyans.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        banyanTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(b.x, b.y + 4.7 * b.scale, b.z);
        dummy.updateMatrix();
        banyanCrownRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(b.color);
        banyanCrownRef.current!.setColorAt(i, color);
      });
      banyanTrunkRef.current.instanceMatrix.needsUpdate = true;
      banyanCrownRef.current.instanceMatrix.needsUpdate = true;
      if (banyanCrownRef.current.instanceColor) banyanCrownRef.current.instanceColor.needsUpdate = true;
    }

    if (bananaRef.current) {
      bananas.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        bananaRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(b.color);
        bananaRef.current!.setColorAt(i, color);
      });
      bananaRef.current.instanceMatrix.needsUpdate = true;
      if (bananaRef.current.instanceColor) bananaRef.current.instanceColor.needsUpdate = true;
    }

    if (shrubRef.current) {
      shrubs.forEach((s, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        shrubRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(s.color);
        shrubRef.current!.setColorAt(i, color);
      });
      shrubRef.current.instanceMatrix.needsUpdate = true;
      if (shrubRef.current.instanceColor) shrubRef.current.instanceColor.needsUpdate = true;
    }
  }, [palms, broadleafs, banyans, bananas, shrubs]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      foliageMaterial.dispose();
    };
  }, [geometries, foliageMaterial]);

  useFrame((state) => {
    windTimeUniform.value = state.clock.elapsedTime;
  });

  return (
    <group name="indian-vegetation">
      {palms.length > 0 && (
        <>
          <instancedMesh ref={palmTrunkRef} args={[geometries.palmTrunk, undefined, palms.length]}>
            <meshStandardMaterial color="#7a5b3e" roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={palmCrownRef} args={[geometries.palmCrown, foliageMaterial, palms.length]} />
        </>
      )}

      {broadleafs.length > 0 && (
        <>
          <instancedMesh ref={broadTrunkRef} args={[geometries.broadTrunk, undefined, broadleafs.length]}>
            <meshStandardMaterial color="#614632" roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={broadCrownRef} args={[geometries.broadCrown, foliageMaterial, broadleafs.length]} />
        </>
      )}

      {banyans.length > 0 && (
        <>
          <instancedMesh ref={banyanTrunkRef} args={[geometries.banyanTrunk, undefined, banyans.length]} castShadow>
            <meshStandardMaterial color="#59402d" roughness={0.95} />
          </instancedMesh>
          <instancedMesh ref={banyanCrownRef} args={[geometries.banyanCrown, foliageMaterial, banyans.length]} castShadow />
        </>
      )}

      {bananas.length > 0 && (
        <instancedMesh ref={bananaRef} args={[geometries.bananaPlant, foliageMaterial, bananas.length]} />
      )}

      {shrubs.length > 0 && (
        <instancedMesh ref={shrubRef} args={[geometries.shrubGeom, foliageMaterial, shrubs.length]} />
      )}
    </group>
  );
}
