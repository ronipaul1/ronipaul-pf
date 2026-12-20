import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { StationArchitectureConfig } from "./stationConfig";

interface StationFurnitureProps {
  config: StationArchitectureConfig;
}

/**
 * Instanced platform furniture & landscaping:
 * - Teak-and-steel passenger benches
 * - Landscaped stone flower planters with lush shrubs & colorful blossoms
 * - Stainless steel twin recycling dustbins
 * - Modern passenger Information Kiosk
 */
export function StationFurniture({ config }: StationFurnitureProps) {
  const {
    platformWidth,
    platformSide,
    canopyLength,
    canopyOffsetZ,
    benchCount,
    planterCount,
    accentPrimary,
    accentSecondary,
  } = config;

  const deckY = 1.12;
  const outerEdgeSign = platformSide;
  const benchSeatRef = useRef<THREE.InstancedMesh>(null);
  const benchBackRef = useRef<THREE.InstancedMesh>(null);
  const benchFrameRef = useRef<THREE.InstancedMesh>(null);
  const planterBoxRef = useRef<THREE.InstancedMesh>(null);
  const planterBushRef = useRef<THREE.InstancedMesh>(null);
  const planterFlowerRef = useRef<THREE.InstancedMesh>(null);
  const binRef = useRef<THREE.InstancedMesh>(null);

  const benchPositions = useMemo(() => {
    const list: number[] = [];
    const span = canopyLength - 18;
    for (let i = 0; i < benchCount; i++) {
      const t = benchCount === 1 ? 0.5 : i / (benchCount - 1);
      const z = canopyOffsetZ - span * 0.5 + t * span;
      list.push(z);
    }
    return list;
  }, [benchCount, canopyLength, canopyOffsetZ]);

  const planterPositions = useMemo(() => {
    const list: number[] = [];
    const span = canopyLength + 6;
    for (let i = 0; i < planterCount; i++) {
      const t = planterCount === 1 ? 0.5 : i / (planterCount - 1);
      const z = canopyOffsetZ - span * 0.5 + t * span;
      list.push(z);
    }
    return list;
  }, [planterCount, canopyLength, canopyOffsetZ]);

  const binPositions = useMemo(() => [-32, -10, 12, 34].map((z) => canopyOffsetZ + z), [canopyOffsetZ]);

  const geoms = useMemo(() => {
    const seat = new THREE.BoxGeometry(0.62, 0.08, 2.35);
    const back = new THREE.BoxGeometry(0.08, 0.45, 2.35);
    const frame = new THREE.BoxGeometry(0.66, 0.42, 2.4);
    const pBox = new THREE.BoxGeometry(1.15, 0.62, 2.1);
    const pBush = new THREE.IcosahedronGeometry(0.68, 1);
    pBush.scale(0.82, 0.62, 1.38);
    const pFlower = new THREE.IcosahedronGeometry(0.16, 0);
    const bin = new THREE.CylinderGeometry(0.22, 0.2, 0.85, 10);
    return { seat, back, frame, pBox, pBush, pFlower, bin };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const benchX = outerEdgeSign * (platformWidth * 0.5 - 2.15);
    const planterX = outerEdgeSign * (platformWidth * 0.5 - 1.15);
    const binX = outerEdgeSign * (platformWidth * 0.5 - 1.75);

    if (benchSeatRef.current && benchBackRef.current && benchFrameRef.current) {
      benchPositions.forEach((z, i) => {
        dummy.position.set(benchX, deckY + 0.46, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        benchSeatRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(benchX + outerEdgeSign * 0.26, deckY + 0.72, z);
        dummy.rotation.set(0, 0, -outerEdgeSign * 0.14);
        dummy.updateMatrix();
        benchBackRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(benchX, deckY + 0.21, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        benchFrameRef.current!.setMatrixAt(i, dummy.matrix);
      });
      benchSeatRef.current.instanceMatrix.needsUpdate = true;
      benchBackRef.current.instanceMatrix.needsUpdate = true;
      benchFrameRef.current.instanceMatrix.needsUpdate = true;
    }

    if (planterBoxRef.current && planterBushRef.current && planterFlowerRef.current) {
      const flowerColors = ["#f43f5e", "#fb923c", "#facc15"];
      const c = new THREE.Color();
      planterPositions.forEach((z, i) => {
        dummy.position.set(planterX, deckY + 0.31, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        planterBoxRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(planterX, deckY + 0.76, z);
        dummy.updateMatrix();
        planterBushRef.current!.setMatrixAt(i, dummy.matrix);

        // Pair of blossoms per planter
        for (let f = 0; f < 2; f++) {
          dummy.position.set(
            planterX + (f === 0 ? -0.18 : 0.18),
            deckY + 1.12,
            z + (f === 0 ? -0.45 : 0.45)
          );
          dummy.updateMatrix();
          planterFlowerRef.current!.setMatrixAt(i * 2 + f, dummy.matrix);
          c.set(flowerColors[(i + f) % flowerColors.length]);
          planterFlowerRef.current!.setColorAt(i * 2 + f, c);
        }
      });
      planterBoxRef.current.instanceMatrix.needsUpdate = true;
      planterBushRef.current.instanceMatrix.needsUpdate = true;
      planterFlowerRef.current.instanceMatrix.needsUpdate = true;
      if (planterFlowerRef.current.instanceColor) {
        planterFlowerRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (binRef.current) {
      binPositions.forEach((z, i) => {
        dummy.position.set(binX, deckY + 0.425, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        binRef.current!.setMatrixAt(i, dummy.matrix);
      });
      binRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [benchPositions, planterPositions, binPositions, outerEdgeSign, platformWidth]);

  useEffect(() => {
    return () => {
      Object.values(geoms).forEach((g) => g.dispose());
    };
  }, [geoms]);

  return (
    <group name="station-furniture">
      {/* Teak-and-steel passenger benches */}
      <instancedMesh ref={benchSeatRef} args={[geoms.seat, undefined, benchPositions.length]} castShadow>
        <meshStandardMaterial color="#8c5832" roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={benchBackRef} args={[geoms.back, undefined, benchPositions.length]} castShadow>
        <meshStandardMaterial color="#8c5832" roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={benchFrameRef} args={[geoms.frame, undefined, benchPositions.length]}>
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
      </instancedMesh>

      {/* Landscaped stone planters & flowering shrubs */}
      <instancedMesh ref={planterBoxRef} args={[geoms.pBox, undefined, planterPositions.length]} receiveShadow>
        <meshStandardMaterial color="#9ca3af" roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={planterBushRef} args={[geoms.pBush, undefined, planterPositions.length]} castShadow>
        <meshStandardMaterial color="#3c7d36" roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={planterFlowerRef} args={[geoms.pFlower, undefined, planterPositions.length * 2]}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>

      {/* Stainless recycling dustbins */}
      <instancedMesh ref={binRef} args={[geoms.bin, undefined, binPositions.length]}>
        <meshStandardMaterial color={accentSecondary} metalness={0.45} roughness={0.4} />
      </instancedMesh>

      {/* Modern Passenger Information Kiosk near central entrance */}
      <group position={[outerEdgeSign * (platformWidth * 0.5 - 2.3), deckY, -4.5]}>
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[0.9, 2.3, 1.35]} />
          <meshStandardMaterial color={accentPrimary} roughness={0.4} metalness={0.25} />
        </mesh>
        {/* Illuminated info touchscreen panel */}
        <mesh position={[-outerEdgeSign * 0.46, 1.35, 0]}>
          <boxGeometry args={[0.04, 0.85, 0.95]} />
          <meshStandardMaterial color="#0f172a" emissive="#38bdf8" emissiveIntensity={0.65} />
        </mesh>
        <mesh position={[0, 2.42, 0]}>
          <boxGeometry args={[1.05, 0.24, 1.48]} />
          <meshStandardMaterial color="#ffb627" roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}
