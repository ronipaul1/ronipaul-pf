import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { RailwayRouteData } from "../route/railwayRoute";
import { getUrbanAvenueCurve } from "./terrainMath";

interface RoadNetworkProps {
  route: RailwayRouteData;
}

/**
 * Lightweight Indian road network featuring:
 * - Parallel two-lane urban & tech district avenue with footpaths, dashed markings,
 *   Indian streetlights, bus stop, and traffic signals.
 * - Rural Bengal connecting village road.
 */
export function RoadNetwork({ route }: RoadNetworkProps) {
  const dashRef = useRef<THREE.InstancedMesh>(null);
  const lampPoleRef = useRef<THREE.InstancedMesh>(null);
  const lampHeadRef = useRef<THREE.InstancedMesh>(null);

  const avenueCurve = useMemo(() => getUrbanAvenueCurve(route), [route]);

  const { asphaltGeom, footpathGeom, dashTransforms, lampTransforms } = useMemo(() => {
    const segs = 120;
    const roadHalfW = 4.6;
    const pathHalfW = 6.2;

    const buildRibbon = (halfW: number, yOffset: number) => {
      const positions: number[] = [];
      const indices: number[] = [];
      const up = new THREE.Vector3(0, 1, 0);
      const side = new THREE.Vector3();

      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = avenueCurve.getPointAt(t);
        const tan = avenueCurve.getTangentAt(t).normalize();
        side.crossVectors(up, tan).normalize();

        positions.push(
          p.x - side.x * halfW,
          p.y + yOffset,
          p.z - side.z * halfW,
          p.x + side.x * halfW,
          p.y + yOffset,
          p.z + side.z * halfW
        );
      }

      for (let i = 0; i < segs; i++) {
        const a = i * 2;
        const b = i * 2 + 1;
        const c = (i + 1) * 2 + 1;
        const d = (i + 1) * 2;
        indices.push(a, d, b);
        indices.push(b, d, c);
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geom.setIndex(indices);
      geom.computeVertexNormals();
      return geom;
    };

    const asphalt = buildRibbon(roadHalfW, 0.05);
    const footpath = buildRibbon(pathHalfW, 0.02);

    const dashes: Array<{ pos: THREE.Vector3; rotY: number }> = [];
    const lamps: Array<{ pos: THREE.Vector3; rotY: number }> = [];
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3();

    const len = avenueCurve.getLength();
    for (let d = 6; d < len - 6; d += 7.5) {
      const t = d / len;
      const p = avenueCurve.getPointAt(t);
      const tan = avenueCurve.getTangentAt(t).normalize();
      dashes.push({ pos: p.clone().setY(p.y + 0.07), rotY: Math.atan2(tan.x, tan.z) });
    }

    for (let d = 14; d < len - 14; d += 26) {
      const t = d / len;
      const p = avenueCurve.getPointAt(t);
      const tan = avenueCurve.getTangentAt(t).normalize();
      side.crossVectors(up, tan).normalize();
      const rotY = Math.atan2(tan.x, tan.z);

      lamps.push({
        pos: p.clone().addScaledVector(side, -5.4),
        rotY: rotY + Math.PI * 0.5,
      });
    }

    return {
      asphaltGeom: asphalt,
      footpathGeom: footpath,
      dashTransforms: dashes,
      lampTransforms: lamps,
    };
  }, [avenueCurve]);

  const dashGeom = useMemo(() => new THREE.BoxGeometry(0.18, 0.02, 2.8), []);
  const poleGeom = useMemo(() => new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8), []);
  const headGeom = useMemo(() => new THREE.BoxGeometry(0.85, 0.14, 0.32), []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (dashRef.current) {
      dashTransforms.forEach((d, idx) => {
        dummy.position.copy(d.pos);
        dummy.rotation.set(0, d.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dashRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      dashRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lampPoleRef.current && lampHeadRef.current) {
      lampTransforms.forEach((l, idx) => {
        dummy.position.set(l.pos.x, l.pos.y + 2.6, l.pos.z);
        dummy.rotation.set(0, l.rotY, 0);
        dummy.updateMatrix();
        lampPoleRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(
          l.pos.x + Math.sin(l.rotY) * 0.45,
          l.pos.y + 5.15,
          l.pos.z + Math.cos(l.rotY) * 0.45
        );
        dummy.updateMatrix();
        lampHeadRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      lampPoleRef.current.instanceMatrix.needsUpdate = true;
      lampHeadRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [dashTransforms, lampTransforms]);

  useEffect(() => {
    return () => {
      asphaltGeom.dispose();
      footpathGeom.dispose();
      dashGeom.dispose();
      poleGeom.dispose();
      headGeom.dispose();
    };
  }, [asphaltGeom, footpathGeom, dashGeom, poleGeom, headGeom]);

  // Bus stop & traffic signal placement along avenue
  const busStopSample = useMemo(() => {
    const p = avenueCurve.getPointAt(0.32);
    const tan = avenueCurve.getTangentAt(0.32).normalize();
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), tan).normalize();
    return {
      pos: p.clone().addScaledVector(right, -5.8),
      rotY: Math.atan2(tan.x, tan.z),
    };
  }, [avenueCurve]);

  const signalSample = useMemo(() => {
    const p = avenueCurve.getPointAt(0.55);
    const tan = avenueCurve.getTangentAt(0.55).normalize();
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), tan).normalize();
    return {
      pos: p.clone().addScaledVector(right, 5.4),
      rotY: Math.atan2(tan.x, tan.z),
    };
  }, [avenueCurve]);

  return (
    <group name="indian-road-network">
      {/* Urban Footpaths & Asphalt Road */}
      <mesh geometry={footpathGeom} receiveShadow>
        <meshStandardMaterial color="#b2b7bf" roughness={0.9} />
      </mesh>
      <mesh geometry={asphaltGeom} receiveShadow>
        <meshStandardMaterial color="#383d45" roughness={0.86} />
      </mesh>

      {/* Center dashed lane dividers */}
      <instancedMesh ref={dashRef} args={[dashGeom, undefined, dashTransforms.length]}>
        <meshStandardMaterial color="#f1f5f9" roughness={0.7} />
      </instancedMesh>

      {/* Streetlights */}
      <instancedMesh ref={lampPoleRef} args={[poleGeom, undefined, lampTransforms.length]}>
        <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={lampHeadRef} args={[headGeom, undefined, lampTransforms.length]}>
        <meshStandardMaterial color="#e2e8f0" emissive="#fef3c7" emissiveIntensity={0.4} />
      </instancedMesh>

      {/* Indian Bus Stop Shelter */}
      <group position={busStopSample.pos} rotation={[0, busStopSample.rotY, 0]}>
        <mesh position={[0, 1.35, 0]} castShadow>
          <boxGeometry args={[1.6, 2.5, 5.2]} />
          <meshStandardMaterial color="#1e3a5f" roughness={0.5} />
        </mesh>
        <mesh position={[0.45, 2.68, 0]} castShadow>
          <boxGeometry args={[2.3, 0.14, 5.6]} />
          <meshStandardMaterial color="#0c8b82" roughness={0.45} />
        </mesh>
      </group>

      {/* Indian Traffic Signal Gantry */}
      <group position={signalSample.pos} rotation={[0, signalSample.rotY, 0]}>
        <mesh position={[0, 2.4, 0]}>
          <cylinderGeometry args={[0.09, 0.11, 4.8, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.5} />
        </mesh>
        <mesh position={[0, 4.3, 0]}>
          <boxGeometry args={[0.42, 1.15, 0.42]} />
          <meshStandardMaterial color="#111827" roughness={0.6} />
        </mesh>
        <mesh position={[0, 4.55, 0.22]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0, 4.05, 0.22]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Rural Bengal village lane passing behind Station A */}
      <mesh position={[-36, 0.04, 155]} rotation={[-Math.PI / 2, 0, 0.12]} receiveShadow>
        <planeGeometry args={[5.5, 260]} />
        <meshStandardMaterial color="#9e8765" roughness={0.96} />
      </mesh>
    </group>
  );
}
