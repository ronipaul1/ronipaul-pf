import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { buildStationArchCurve, type StationArchitectureConfig } from "./stationConfig";

interface StationLightingProps {
  config: StationArchitectureConfig;
}

/**
 * Warm amber architectural station lighting:
 * - Emissive linear ceiling strips mounted beneath the canopy arches
 * - Low pedestrian bollard path lights along the platform planters
 * Uses zero per-fixture real-time PointLights for mobile-grade performance.
 */
export function StationLighting({ config }: StationLightingProps) {
  const {
    platformWidth,
    platformSide,
    canopyLength,
    canopyOffsetZ,
    lightingWarmColor,
  } = config;

  const deckY = 1.12;
  const outerEdgeSign = platformSide;
  const ceilingStripRef = useRef<THREE.InstancedMesh>(null);
  const bollardPostRef = useRef<THREE.InstancedMesh>(null);
  const bollardGlowRef = useRef<THREE.InstancedMesh>(null);

  const archCurve = useMemo(() => buildStationArchCurve(config), [config]);

  const ceilingSpecs = useMemo(() => {
    const bayCount = 8;
    const baySpacing = canopyLength / bayCount;
    const arr: Array<{ x: number; y: number; z: number; rotZ: number }> = [];
    const pt = archCurve.getPointAt(0.36);
    const tan = archCurve.getTangentAt(0.36).normalize();
    const rotZ = Math.atan2(tan.y, tan.x);
    // Outward/upward arch normal in XY plane (mirrors StationRoof buildVaultSurfaceGeometry)
    const nX = platformSide * tan.y;
    const nY = -platformSide * tan.x;

    for (let i = 0; i < bayCount; i++) {
      const z = canopyOffsetZ - canopyLength * 0.5 + (i + 0.5) * baySpacing;
      arr.push({ x: pt.x - nX * 0.22, y: pt.y - nY * 0.22, z, rotZ });
    }
    return arr;
  }, [archCurve, canopyLength, canopyOffsetZ, platformSide]);

  const bollardZPositions = useMemo(() => {
    const arr: number[] = [];
    for (let z = -42; z <= 42; z += 14) {
      arr.push(canopyOffsetZ + z);
    }
    return arr;
  }, [canopyOffsetZ]);

  const geoms = useMemo(() => {
    const strip = new THREE.BoxGeometry(1.45, 0.08, 0.16);
    const bPost = new THREE.CylinderGeometry(0.08, 0.09, 0.92, 8);
    const bGlow = new THREE.CylinderGeometry(0.085, 0.085, 0.24, 8);
    return { strip, bPost, bGlow };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (ceilingStripRef.current) {
      ceilingSpecs.forEach((s, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, 0, s.rotZ);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ceilingStripRef.current!.setMatrixAt(i, dummy.matrix);
      });
      ceilingStripRef.current.instanceMatrix.needsUpdate = true;
    }

    const bollardX = outerEdgeSign * (platformWidth * 0.5 - 1.15);
    if (bollardPostRef.current && bollardGlowRef.current) {
      bollardZPositions.forEach((z, i) => {
        dummy.position.set(bollardX, deckY + 0.46, z + 3.4);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bollardPostRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(bollardX, deckY + 0.88, z + 3.4);
        dummy.updateMatrix();
        bollardGlowRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bollardPostRef.current.instanceMatrix.needsUpdate = true;
      bollardGlowRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [ceilingSpecs, bollardZPositions, outerEdgeSign, platformWidth]);

  useEffect(() => {
    return () => {
      Object.values(geoms).forEach((g) => g.dispose());
    };
  }, [geoms]);

  return (
    <group name="station-lighting">
      <instancedMesh ref={ceilingStripRef} args={[geoms.strip, undefined, ceilingSpecs.length]}>
        <meshStandardMaterial
          color="#fff7e6"
          emissive={lightingWarmColor}
          emissiveIntensity={1.4}
        />
      </instancedMesh>

      <instancedMesh ref={bollardPostRef} args={[geoms.bPost, undefined, bollardZPositions.length]}>
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={bollardGlowRef} args={[geoms.bGlow, undefined, bollardZPositions.length]}>
        <meshStandardMaterial
          color="#fef3c7"
          emissive={lightingWarmColor}
          emissiveIntensity={1.5}
        />
      </instancedMesh>
    </group>
  );
}
