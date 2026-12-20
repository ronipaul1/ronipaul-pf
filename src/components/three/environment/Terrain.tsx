import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { ENVIRONMENT_BOUNDS } from "../config/environmentConfig";
import { getAdaptiveRenderQuality } from "../config/performanceConfig";
import {
  queryDistanceToRiver,
  queryNearestTrack,
  sampleTerrainHeight,
} from "./terrainMath";

interface TerrainChunkSpec {
  id: string;
  geometry: THREE.BufferGeometry;
}

const COL_LUSH_GRASS = new THREE.Color("#6b9e45");
const COL_PADDY_GREEN = new THREE.Color("#5b8f38");
const COL_SOIL_BANK = new THREE.Color("#8a7454");
const COL_RIVER_SAND = new THREE.Color("#a8936e");
const COL_HILL_FOREST = new THREE.Color("#4f7d3a");
const COL_ROCK_SLOPE = new THREE.Color("#6f7378");
const COL_URBAN_GROUND = new THREE.Color("#9ba1a8");
const COL_TECH_LAWN = new THREE.Color("#6fa856");
const COL_BALLAST_SHOULDER = new THREE.Color("#73746e");

function computeVertexColor(x: number, y: number, z: number, target: THREE.Color): THREE.Color {
  const track = queryNearestTrack(x, z);
  const trackDist = Math.sqrt(track.distSq);
  const d = track.distanceAlongRoute;
  const riverDist = queryDistanceToRiver(x, z);

  // Riverbed & sandbanks
  if (y < -0.55 || riverDist < 24) {
    target.copy(COL_RIVER_SAND);
    if (riverDist > 18) target.lerp(COL_SOIL_BANK, (riverDist - 18) / 6);
    return target;
  }

  // Steep rocky slopes on high hills
  if (y > 9.5) {
    const rockFactor = Math.min(1, (y - 9.5) / 14);
    target.copy(COL_HILL_FOREST).lerp(COL_ROCK_SLOPE, rockFactor * 0.55);
    return target;
  }

  if (y > 2.2) {
    target.copy(COL_LUSH_GRASS).lerp(COL_HILL_FOREST, Math.min(1, (y - 2.2) / 7));
  } else if (d < 420) {
    // Rural Bengal lush paddy plains
    const checker = Math.sin(x * 0.045) * Math.cos(z * 0.045);
    target.copy(checker > 0 ? COL_PADDY_GREEN : COL_LUSH_GRASS);
  } else if (d >= 860 && d < 1180 && trackDist < 110) {
    // Urban ground green-park & concrete verge blend
    const vergeColor = new THREE.Color("#7c8f73");
    target.copy(COL_URBAN_GROUND).lerp(vergeColor, Math.min(1, trackDist / 50));
    target.lerp(COL_LUSH_GRASS, Math.max(0, (trackDist - 55) / 55));
  } else if (d >= 1180 && trackDist < 130) {
    // Technology campus manicured lawns
    target.copy(COL_TECH_LAWN);
  } else {
    target.copy(COL_LUSH_GRASS);
  }

  // Subtle railway embankment shoulder tint right along ground track
  if (trackDist < 11 && track.trackY <= 0.35) {
    target.lerp(COL_BALLAST_SHOULDER, (11 - trackDist) / 11 * 0.55);
  }

  return target;
}

function createTerrainDetailTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#ebebeb";
  ctx.fillRect(0, 0, size, size);

  // Subtle organic ground grain so vertex-colored fields & slopes feel natural
  for (let i = 0; i < 2400; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    const shade = 212 + (i % 40);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade - 4})`;
    ctx.fillRect(px, py, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Chunked continuous Indian terrain system (12 frustum-culled chunks)
 * covering agricultural plains, carved river valley, rolling hills, and urban ground.
 */
export function Terrain() {
  const detailTexture = useMemo(() => createTerrainDetailTexture(), []);

  const chunks = useMemo<TerrainChunkSpec[]>(() => {
    const { minX, maxX, minZ, maxZ, chunkCols, chunkRows } = ENVIRONMENT_BOUNDS;
    const chunkSegments = getAdaptiveRenderQuality().terrainSegments;
    const chunkW = (maxX - minX) / chunkCols;
    const chunkD = (maxZ - minZ) / chunkRows;
    const list: TerrainChunkSpec[] = [];
    const tmpColor = new THREE.Color();

    for (let row = 0; row < chunkRows; row++) {
      for (let col = 0; col < chunkCols; col++) {
        const x0 = minX + col * chunkW;
        const z0 = minZ + row * chunkD;

        const geom = new THREE.PlaneGeometry(chunkW, chunkD, chunkSegments, chunkSegments);
        geom.rotateX(-Math.PI / 2);

        const posAttr = geom.attributes.position as THREE.BufferAttribute;
        const colors = new Float32Array(posAttr.count * 3);

        for (let i = 0; i < posAttr.count; i++) {
          const wx = posAttr.getX(i) + x0 + chunkW * 0.5;
          const wz = posAttr.getZ(i) + z0 + chunkD * 0.5;
          const wy = sampleTerrainHeight(wx, wz);

          posAttr.setXYZ(i, wx, wy, wz);
          computeVertexColor(wx, wy, wz, tmpColor);
          colors[i * 3] = tmpColor.r;
          colors[i * 3 + 1] = tmpColor.g;
          colors[i * 3 + 2] = tmpColor.b;
        }

        geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        geom.computeVertexNormals();
        geom.computeBoundingBox();
        geom.computeBoundingSphere();

        list.push({ id: `terrain-${col}-${row}`, geometry: geom });
      }
    }
    return list;
  }, []);

  useEffect(() => {
    return () => {
      detailTexture.dispose();
      chunks.forEach((c) => c.geometry.dispose());
    };
  }, [detailTexture, chunks]);

  return (
    <group name="indian-terrain">
      {chunks.map((chunk) => (
        <mesh key={chunk.id} geometry={chunk.geometry} receiveShadow>
          <meshStandardMaterial map={detailTexture} vertexColors roughness={0.95} metalness={0.02} />
        </mesh>
      ))}
    </group>
  );
}
