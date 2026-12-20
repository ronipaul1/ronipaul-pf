import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createSeededRandom } from "../config/environmentConfig";
import {
  getUrbanAvenueCurve,
  isPlacementSafe,
  sampleTerrainHeight,
} from "./terrainMath";
import type { RailwayRouteData } from "../route/railwayRoute";

interface UrbanBuildingSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  w: number;
  h: number;
  d: number;
  wallColor: string;
  trimColor: string;
  hasWaterTank: boolean;
  shopLabel?: string;
}

const URBAN_WALLS = ["#f1eadf", "#e6d8c3", "#d8c3a5", "#cbd5e1", "#e8b498", "#d7e3d4"];
const URBAN_TRIMS = ["#64748b", "#92400e", "#0f766e", "#1e3a8a"];
const SHOP_LABELS = [
  "चाय & SNACKS",
  "বই ঘর · BOOKS",
  "METRO PLAZA",
  "BHARAT STORES",
];

function createUrbanSignTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillStyle = "#ffffff";
  ctx.font = '700 44px "Inter", "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 72);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createApartmentWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 256);

  const cols = 4;
  const rows = 5;
  const cellW = 256 / cols;
  const cellH = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + 12;
      const wy = r * cellH + 10;
      const lit = (r * 3 + c * 5) % 4 === 0;
      ctx.fillStyle = lit ? "#fef08a" : "#1e293b";
      ctx.fillRect(wx, wy, cellW - 24, cellH - 22);
      // Window divider mullion
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(wx + (cellW - 24) * 0.5 - 1, wy, 2, cellH - 22);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Zone D — Modern Indian Urban District with varied multi-story apartments,
 * window-grid facades, foundation plinths, rooftop water tanks, and bilingual shopfronts.
 */
export function UrbanDistrict({ route }: { route: RailwayRouteData }) {
  const avenueCurve = useMemo(() => getUrbanAvenueCurve(route), [route]);
  const windowTexture = useMemo(() => createApartmentWindowTexture(), []);

  const signTextures = useMemo(() => {
    const map = new Map<string, THREE.CanvasTexture>();
    for (const label of SHOP_LABELS) {
      map.set(label, createUrbanSignTexture(label));
    }
    return map;
  }, []);

  useEffect(() => {
    return () => {
      windowTexture.dispose();
      signTextures.forEach((t) => t.dispose());
    };
  }, [windowTexture, signTextures]);

  const buildings = useMemo<UrbanBuildingSpec[]>(() => {
    const rand = createSeededRandom(3051);
    const list: UrbanBuildingSpec[] = [];

    for (let i = 0; i < 28; i++) {
      const t = 0.03 + (i / 28) * 0.54 + (rand() - 0.5) * 0.015;
      const p = avenueCurve.getPointAt(Math.min(0.95, Math.max(0.02, t)));
      const tan = avenueCurve.getTangentAt(Math.min(0.95, Math.max(0.02, t))).normalize();
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), tan).normalize();

      // Varied depth rows on left/urban side + distant blocks on far right horizon
      const rowOffset =
        i % 4 === 0
          ? -15 - rand() * 4
          : i % 4 === 1
          ? -32 - rand() * 12
          : i % 4 === 2
          ? 54 + rand() * 16
          : 15 + rand() * 4;
      const bx = p.x + right.x * rowOffset;
      const bz = p.z + right.z * rowOffset;
      if (!isPlacementSafe(bx, bz, 18, true)) continue;

      const by = sampleTerrainHeight(bx, bz);
      const floors = 2 + Math.floor(rand() * 6);
      const h = floors * 3.1 + 1.2;

      list.push({
        id: `urban-${i}`,
        x: bx,
        y: by,
        z: bz,
        rotY: Math.atan2(tan.x, tan.z) + (rowOffset > 0 ? -Math.PI * 0.5 : Math.PI * 0.5),
        w: 8 + rand() * 6.5,
        h,
        d: 8 + rand() * 5.5,
        wallColor: URBAN_WALLS[Math.floor(rand() * URBAN_WALLS.length)],
        trimColor: URBAN_TRIMS[Math.floor(rand() * URBAN_TRIMS.length)],
        hasWaterTank: rand() > 0.35,
        shopLabel: floors <= 3 && i % 2 === 0 ? SHOP_LABELS[i % SHOP_LABELS.length] : undefined,
      });
    }
    return list;
  }, [avenueCurve]);

  return (
    <group name="urban-india-district">
      {buildings.map((b) => (
        <group key={b.id} position={[b.x, b.y, b.z]} rotation={[0, b.rotY, 0]}>
          {/* Grounded concrete foundation plinth so buildings never float on slopes */}
          <mesh position={[0, -0.9, 0]} receiveShadow>
            <boxGeometry args={[b.w + 0.6, 2.0, b.d + 0.6]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.9} />
          </mesh>

          {/* Main tower volume with crisp apartment window grid */}
          <mesh position={[0, b.h * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial map={windowTexture} color={b.wallColor} roughness={0.82} />
          </mesh>

          {/* Horizontal balcony / floor accent ledges */}
          {[0.38, 0.68].map((frac, idx) => (
            <mesh key={idx} position={[0, b.h * frac, 0]}>
              <boxGeometry args={[b.w + 0.45, 0.24, b.d + 0.45]} />
              <meshStandardMaterial color={b.trimColor} roughness={0.7} />
            </mesh>
          ))}

          {/* Rooftop parapet & iconic Indian overhead water tank */}
          <mesh position={[0, b.h + 0.3, 0]}>
            <boxGeometry args={[b.w + 0.2, 0.6, b.d + 0.2]} />
            <meshStandardMaterial color={b.trimColor} roughness={0.75} />
          </mesh>
          {b.hasWaterTank && (
            <mesh position={[b.w * 0.24, b.h + 1.2, -b.d * 0.18]} castShadow>
              <cylinderGeometry args={[0.75, 0.75, 1.35, 10]} />
              <meshStandardMaterial color="#111827" roughness={0.55} />
            </mesh>
          )}

          {/* Ground-floor local shop signboard */}
          {b.shopLabel && signTextures.get(b.shopLabel) && (
            <mesh position={[0, 3.1, b.d * 0.5 + 0.12]}>
              <planeGeometry args={[b.w * 0.78, 1.1]} />
              <meshBasicMaterial map={signTextures.get(b.shopLabel)} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
