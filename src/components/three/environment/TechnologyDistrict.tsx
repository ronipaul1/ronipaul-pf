import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createSeededRandom } from "../config/environmentConfig";
import {
  getUrbanAvenueCurve,
  isPlacementSafe,
  sampleTerrainHeight,
} from "./terrainMath";
import type { RailwayRouteData } from "../route/railwayRoute";

interface TechBuildingSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  w: number;
  h: number;
  d: number;
  glassColor: string;
  style: "tower" | "campus" | "atrium";
}

const GLASS_TINTS = ["#2a6c8e", "#1d7a8c", "#2d6d96", "#235478"];

function createCurtainGlassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.5, "#dbeafe");
  grad.addColorStop(1, "#bae6fd");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp aluminum mullion grid
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 4;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Zone E — Contemporary Indian Technology & Innovation District.
 * Places glass-fronted IT campuses, landscaped gardens, and pedestrian plazas
 * while leaving Station C and future GetMe Startup Junction footprints open.
 */
export function TechnologyDistrict({ route }: { route: RailwayRouteData }) {
  const avenueCurve = useMemo(() => getUrbanAvenueCurve(route), [route]);
  const curtainGlassTex = useMemo(() => createCurtainGlassTexture(), []);

  useEffect(() => {
    return () => curtainGlassTex.dispose();
  }, [curtainGlassTex]);

  const campuses = useMemo<TechBuildingSpec[]>(() => {
    const rand = createSeededRandom(9012);
    const list: TechBuildingSpec[] = [];

    for (let i = 0; i < 14; i++) {
      const t = 0.58 + (i / 14) * 0.38;
      const p = avenueCurve.getPointAt(t);
      const tan = avenueCurve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), tan).normalize();

      const lateral = i % 3 === 0 ? -18 - rand() * 7 : i % 3 === 1 ? -42 - rand() * 14 : 46 + rand() * 16;
      const bx = p.x + right.x * lateral;
      const bz = p.z + right.z * lateral;
      if (!isPlacementSafe(bx, bz, 22, true)) continue;

      const by = sampleTerrainHeight(bx, bz);
      const styles: Array<TechBuildingSpec["style"]> = ["tower", "campus", "atrium"];

      list.push({
        id: `tech-${i}`,
        x: bx,
        y: by,
        z: bz,
        rotY: Math.atan2(tan.x, tan.z),
        w: 12 + rand() * 8,
        h: 11 + rand() * 16,
        d: 10 + rand() * 7,
        glassColor: GLASS_TINTS[i % GLASS_TINTS.length],
        style: styles[i % styles.length],
      });
    }
    return list;
  }, [avenueCurve]);

  return (
    <group name="technology-innovation-district">
      {campuses.map((c) => (
        <group key={c.id} position={[c.x, c.y, c.z]} rotation={[0, c.rotY, 0]}>
          {/* Grounded campus plinth & landscaped pedestrian plaza */}
          <mesh position={[0, -0.5, 0]} receiveShadow>
            <boxGeometry args={[c.w + 5.5, 1.5, c.d + 5.5]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
          </mesh>

          {/* Main glass curtain-wall structure with aluminum mullion grid */}
          <mesh position={[0, 0.25 + c.h * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[c.w, c.h, c.d]} />
            <meshPhysicalMaterial
              map={curtainGlassTex}
              color={c.glassColor}
              roughness={0.16}
              metalness={0.28}
              clearcoat={0.75}
              clearcoatRoughness={0.14}
            />
          </mesh>

          {/* Crisp aluminum architectural louvers / floor bands */}
          {[0.25, 0.5, 0.75, 1.0].map((frac, idx) => (
            <mesh key={idx} position={[0, 0.25 + c.h * frac, 0]}>
              <boxGeometry args={[c.w + 0.35, 0.32, c.d + 0.35]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.45} />
            </mesh>
          ))}

          {/* Optional upper setback glass penthouse or innovation atrium */}
          {c.style === "tower" && (
            <mesh position={[0, 0.25 + c.h + 2.2, 0]} castShadow>
              <boxGeometry args={[c.w * 0.65, 4.2, c.d * 0.65]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.3} />
            </mesh>
          )}
          {c.style === "atrium" && (
            <mesh position={[c.w * 0.5 + 1.5, 1.85, 0]}>
              <boxGeometry args={[3.2, 3.2, c.d * 0.7]} />
              <meshStandardMaterial color="#0f766e" roughness={0.3} metalness={0.2} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
