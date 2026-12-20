import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createSeededRandom } from "../config/environmentConfig";
import { isPlacementSafe, sampleTerrainHeight } from "./terrainMath";

interface VillageHouseSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  width: number;
  depth: number;
  height: number;
  wallColor: string;
  roofColor: string;
  hasVeranda: boolean;
  isShop?: boolean;
}

const WALL_PALETTE = ["#f4ead8", "#e8d2b0", "#d98b6c", "#e5b87e", "#d66853"];
const ROOF_PALETTE = ["#9f422c", "#b55237", "#843524", "#5c6670"];

function createShopSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#14532d";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = "#ffffff";
  ctx.font = '700 38px "Inter", "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("বাংলার চা · VILLAGE MART", 256, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function VillageHouse({ house, shopSignTex }: { house: VillageHouseSpec; shopSignTex: THREE.CanvasTexture }) {
  const { width, depth, height, wallColor, roofColor, hasVeranda, isShop } = house;
  const plinthH = 0.25;
  const roofH = 1.45;

  return (
    <group position={[house.x, house.y, house.z]} rotation={[0, house.rotY, 0]}>
      {/* Raised plinth / courtyard pad */}
      <mesh position={[0, plinthH * 0.5, 0]} receiveShadow castShadow>
        <boxGeometry args={[width + 1.1, plinthH, depth + (hasVeranda ? 1.8 : 0.9)]} />
        <meshStandardMaterial color="#8f8578" roughness={0.92} />
      </mesh>

      {/* Main brick/plaster walls */}
      <mesh position={[0, plinthH + height * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={wallColor} roughness={0.86} />
      </mesh>

      {/* Sloped pitched terracotta roof (4-sided pyramid prism) */}
      <mesh
        position={[0, plinthH + height + roofH * 0.45, 0]}
        rotation={[0, Math.PI * 0.25, 0]}
        castShadow
      >
        <coneGeometry args={[Math.max(width, depth) * 0.78, roofH, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.78} />
      </mesh>

      {/* Front wooden door */}
      <mesh position={[0, plinthH + 0.95, depth * 0.5 + 0.03]}>
        <boxGeometry args={[0.92, 1.9, 0.06]} />
        <meshStandardMaterial color="#5c3824" roughness={0.82} />
      </mesh>

      {/* Shuttered windows */}
      {([-width * 0.28, width * 0.28] as const).map((wx, i) => (
        <mesh key={i} position={[wx, plinthH + height * 0.58, depth * 0.5 + 0.03]}>
          <boxGeometry args={[0.68, 0.72, 0.06]} />
          <meshStandardMaterial color="#2f5c4e" roughness={0.7} />
        </mesh>
      ))}

      {/* Optional Bengal shaded veranda */}
      {hasVeranda && (
        <group position={[0, plinthH, depth * 0.5 + 0.68]}>
          <mesh position={[0, height * 0.78, 0]} rotation={[0.25, 0, 0]} castShadow>
            <boxGeometry args={[width + 0.35, 0.1, 1.45]} />
            <meshStandardMaterial color={roofColor} roughness={0.8} />
          </mesh>
          {([-width * 0.42, width * 0.42] as const).map((px, idx) => (
            <mesh key={idx} position={[px, height * 0.38, 0.52]}>
              <cylinderGeometry args={[0.06, 0.06, height * 0.76, 6]} />
              <meshStandardMaterial color="#5c3824" roughness={0.85} />
            </mesh>
          ))}
        </group>
      )}

      {/* Optional local village shop signboard */}
      {isShop && (
        <mesh position={[0, plinthH + height + 0.25, depth * 0.5 + 0.42]}>
          <planeGeometry args={[width * 0.85, 0.72]} />
          <meshBasicMaterial map={shopSignTex} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Rural West Bengal village clusters, courtyard houses, village pond,
 * local shop, and riverside shrine flanking the rural railway corridor.
 */
export function RuralVillage() {
  const shopSignTex = useMemo(() => createShopSignTexture(), []);

  useEffect(() => {
    return () => shopSignTex.dispose();
  }, [shopSignTex]);

  const houses = useMemo<VillageHouseSpec[]>(() => {
    const rand = createSeededRandom(2026);
    const anchors: Array<{ cx: number; cz: number; count: number; shopIndex?: number }> = [
      { cx: -38, cz: 78, count: 5, shopIndex: 0 },
      { cx: -48, cz: 225, count: 4 },
      { cx: 42, cz: 238, count: 4, shopIndex: 1 },
      { cx: 68, cz: 375, count: 4 }, // Riverside Bengal cluster near ghat
    ];

    const list: VillageHouseSpec[] = [];
    for (const group of anchors) {
      for (let i = 0; i < group.count; i++) {
        const angle = (i / group.count) * Math.PI * 2 + rand() * 0.4;
        const dist = 7 + rand() * 14;
        const x = group.cx + Math.cos(angle) * dist;
        const z = group.cz + Math.sin(angle) * dist;
        if (!isPlacementSafe(x, z, 20, true)) continue;
        const y = sampleTerrainHeight(x, z);
        if (y < -0.1 || y > 2.2) continue;

        list.push({
          id: `house-${group.cx}-${group.cz}-${i}`,
          x,
          y,
          z,
          rotY: rand() * Math.PI * 2,
          width: 4.4 + rand() * 2.4,
          depth: 3.8 + rand() * 1.8,
          height: 2.7 + rand() * 0.8,
          wallColor: WALL_PALETTE[Math.floor(rand() * WALL_PALETTE.length)],
          roofColor: ROOF_PALETTE[Math.floor(rand() * ROOF_PALETTE.length)],
          hasVeranda: rand() > 0.3,
          isShop: group.shopIndex === i,
        });
      }
    }
    return list;
  }, []);

  const pondY = useMemo(() => sampleTerrainHeight(-32, 145), []);
  const shrineY = useMemo(() => sampleTerrainHeight(48, 392), []);

  return (
    <group name="rural-bengal-village">
      {houses.map((h) => (
        <VillageHouse key={h.id} house={h} shopSignTex={shopSignTex} />
      ))}

      {/* Traditional Bengal village pond (pukur) with stone steps */}
      <group position={[-32, Math.max(-0.08, pondY) + 0.03, 145]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[9.5, 24]} />
          <meshStandardMaterial color="#3b7578" roughness={0.14} metalness={0.28} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
          <ringGeometry args={[9.2, 10.6, 24]} />
          <meshStandardMaterial color="#7d6c53" roughness={0.95} />
        </mesh>
        {/* Pond ghat steps */}
        <mesh position={[8.2, 0.14, 0]}>
          <boxGeometry args={[2.2, 0.3, 3.2]} />
          <meshStandardMaterial color="#9ca3af" roughness={0.85} />
        </mesh>
      </group>

      {/* Small traditional Bengal riverside temple / shrine near river bank */}
      <group position={[48, Math.max(0, shrineY), 392]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.6, 0.6, 4.6]} />
          <meshStandardMaterial color="#d4c6b2" roughness={0.88} />
        </mesh>
        <mesh position={[0, 2.0, 0]} castShadow>
          <boxGeometry args={[3.2, 2.8, 3.2]} />
          <meshStandardMaterial color="#f6efe4" roughness={0.82} />
        </mesh>
        {/* Curving rekha-deul style spire */}
        <mesh position={[0, 4.4, 0]} rotation={[0, Math.PI * 0.25, 0]} castShadow>
          <coneGeometry args={[2.3, 2.6, 4]} />
          <meshStandardMaterial color="#c95b3c" roughness={0.74} />
        </mesh>
        <mesh position={[0, 5.9, 0]}>
          <sphereGeometry args={[0.22, 12, 10]} />
          <meshStandardMaterial color="#eab308" metalness={0.7} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}
