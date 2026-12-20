import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { buildStationArchCurve, type StationArchitectureConfig } from "./stationConfig";

interface StationRoofProps {
  config: StationArchitectureConfig;
}

function createGlassRoofMullionTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "rgba(182, 222, 248, 0.42)";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(226, 232, 240, 0.85)";
  ctx.lineWidth = 5;
  for (let i = 0; i <= 256; i += 64) {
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
  tex.repeat.set(3, 14);
  return tex;
}

function buildVaultSurfaceGeometry(
  curve: THREE.CatmullRomCurve3,
  platformSide: 1 | -1,
  tStart: number,
  tEnd: number,
  zStart: number,
  zEnd: number,
  normalOffset = 0
): THREE.BufferGeometry {
  const uSegs = 16;
  const zSegs = 20;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let zi = 0; zi <= zSegs; zi++) {
    const vz = zi / zSegs;
    const z = THREE.MathUtils.lerp(zStart, zEnd, vz);

    for (let ui = 0; ui <= uSegs; ui++) {
      const vu = ui / uSegs;
      const t = THREE.MathUtils.lerp(tStart, tEnd, vu);
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      // Outward/upward normal in XY plane regardless of platformSide
      const nX = platformSide * tan.y;
      const nY = -platformSide * tan.x;

      positions.push(pt.x + nX * normalOffset, pt.y + nY * normalOffset, z);
      uvs.push(vu, vz);
    }
  }

  const cols = uSegs + 1;
  for (let zi = 0; zi < zSegs; zi++) {
    for (let ui = 0; ui < uSegs; ui++) {
      const a = zi * cols + ui;
      const b = (zi + 1) * cols + ui;
      const c = (zi + 1) * cols + (ui + 1);
      const d = zi * cols + (ui + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Curved architectural roof system combining translucent mullioned glass bays
 * with a warm timber-toned underside soffit ribbon and pearl-white outer trim.
 */
export function StationRoof({ config }: StationRoofProps) {
  const { canopyLength, canopyOffsetZ, roofGlassColor, soffitColor, trimColor } = config;
  const archCurve = useMemo(() => buildStationArchCurve(config), [config]);
  const glassTex = useMemo(() => createGlassRoofMullionTexture(), []);

  const zStart = canopyOffsetZ - canopyLength * 0.5;
  const zEnd = canopyOffsetZ + canopyLength * 0.5;

  const { glassGeom, soffitGeom, trimGeom } = useMemo(() => {
    // Upper curved glass skylight vault over platform & track edge
    const glass = buildVaultSurfaceGeometry(
      archCurve,
      config.platformSide,
      0.42,
      0.99,
      zStart,
      zEnd,
      0.08
    );
    // Warm timber-toned acoustic soffit panel along outer curved roof bay
    const soffit = buildVaultSurfaceGeometry(
      archCurve,
      config.platformSide,
      0.22,
      0.45,
      zStart,
      zEnd,
      0.06
    );
    // Crisp pearl-white outer fascia rim along track-facing canopy edge
    const edgePt = archCurve.getPointAt(0.99);
    const trim = new THREE.BoxGeometry(0.18, 0.24, canopyLength);
    trim.translate(edgePt.x, edgePt.y, canopyOffsetZ);

    return { glassGeom: glass, soffitGeom: soffit, trimGeom: trim };
  }, [archCurve, config.platformSide, zStart, zEnd, canopyLength, canopyOffsetZ]);

  useEffect(() => {
    return () => {
      glassTex.dispose();
      glassGeom.dispose();
      soffitGeom.dispose();
      trimGeom.dispose();
    };
  }, [glassTex, glassGeom, soffitGeom, trimGeom]);

  return (
    <group name="station-roof">
      {/* Translucent mullioned glass roof vault */}
      <mesh geometry={glassGeom}>
        <meshPhysicalMaterial
          map={glassTex}
          color={roofGlassColor}
          transparent
          opacity={0.58}
          roughness={0.14}
          metalness={0.12}
          clearcoat={0.75}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Warm timber-toned acoustic ceiling soffit (inspired by reference image) */}
      <mesh geometry={soffitGeom} castShadow receiveShadow>
        <meshStandardMaterial
          color={soffitColor}
          roughness={0.76}
          metalness={0.04}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Crisp outer edge fascia beam */}
      <mesh geometry={trimGeom}>
        <meshStandardMaterial color={trimColor} roughness={0.35} metalness={0.25} />
      </mesh>
    </group>
  );
}
