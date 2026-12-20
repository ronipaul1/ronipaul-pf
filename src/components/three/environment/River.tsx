import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { WATER_LEVEL_Y } from "../config/environmentConfig";
import { getRiverCurve } from "./terrainMath";
import { WaterSurface } from "./WaterSurface";

interface BoatSpec {
  offsetT: number;
  speed: number;
  lateralOffset: number;
  direction: 1 | -1;
}

const BOATS: BoatSpec[] = [
  { offsetT: 0.22, speed: 0.011, lateralOffset: -5.5, direction: 1 },
  { offsetT: 0.44, speed: 0.009, lateralOffset: 6.2, direction: -1 },
  { offsetT: 0.68, speed: 0.012, lateralOffset: -3.8, direction: 1 },
];

/**
 * Zone B — Winding Indian river passing beneath the railway viaduct,
 * complete with animated water ribbon, stone ghat steps, and gliding wooden boats.
 */
export function River() {
  const riverCurve = useMemo(() => getRiverCurve(), []);
  const boatRefs = useRef<Array<THREE.Group | null>>([]);

  const waterGeom = useMemo(() => {
    const segs = 120;
    const halfW = 24;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3();

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = riverCurve.getPointAt(t);
      const tan = riverCurve.getTangentAt(t).normalize();
      side.crossVectors(up, tan).normalize();

      positions.push(
        p.x - side.x * halfW,
        WATER_LEVEL_Y,
        p.z - side.z * halfW,
        p.x + side.x * halfW,
        WATER_LEVEL_Y,
        p.z + side.z * halfW
      );
      uvs.push(t, 0, t, 1);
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
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }, [riverCurve]);

  useEffect(() => {
    return () => {
      waterGeom.dispose();
    };
  }, [waterGeom]);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTan = useMemo(() => new THREE.Vector3(), []);
  const tmpRight = useMemo(() => new THREE.Vector3(), []);
  const worldUp = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  useFrame((state) => {
    const elapsed = state.clock.elapsedTime;
    for (let i = 0; i < BOATS.length; i++) {
      const boat = boatRefs.current[i];
      if (!boat) continue;
      const spec = BOATS[i];
      const rawT = spec.offsetT + elapsed * spec.speed * spec.direction;
      const t = ((rawT % 0.85) + 0.85) % 0.85 + 0.08;

      riverCurve.getPointAt(t, tmpPos);
      riverCurve.getTangentAt(t, tmpTan).normalize();
      tmpRight.crossVectors(worldUp, tmpTan).normalize();

      boat.position
        .copy(tmpPos)
        .addScaledVector(tmpRight, spec.lateralOffset);
      boat.position.y = WATER_LEVEL_Y + 0.1 + Math.sin(elapsed * 2.1 + i) * 0.04;

      const yaw = Math.atan2(tmpTan.x * spec.direction, tmpTan.z * spec.direction);
      boat.rotation.set(Math.sin(elapsed * 1.6 + i) * 0.03, yaw, Math.cos(elapsed * 1.9 + i) * 0.025);
    }
  });

  return (
    <group name="indian-river-zone">
      <WaterSurface geometry={waterGeom} />

      {/* Traditional Bengali ghat stone steps on the eastern riverbank */}
      <group position={[116, WATER_LEVEL_Y + 0.25, 408]} rotation={[0, -0.78, 0]}>
        {[0, 1, 2, 3, 4].map((step) => (
          <mesh key={step} position={[0, step * 0.22, -step * 0.55]} receiveShadow>
            <boxGeometry args={[8.5, 0.24, 0.7]} />
            <meshStandardMaterial color="#b4aba0" roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Traditional wooden country boats (Nouka) gliding smoothly */}
      {BOATS.map((spec, idx) => (
        <group
          key={idx}
          ref={(el) => {
            boatRefs.current[idx] = el;
          }}
          position={[0, WATER_LEVEL_Y + 0.1, 0]}
        >
          {/* Tapered hull */}
          <mesh scale={[0.9, 0.45, 3.6]} castShadow>
            <sphereGeometry args={[0.85, 10, 8]} />
            <meshStandardMaterial color="#5e3a22" roughness={0.85} />
          </mesh>
          {/* Bamboo/woven arched canopy (chhoi) */}
          <mesh position={[0, 0.45, -0.2]} rotation={[Math.PI * 0.5, 0, 0]}>
            <cylinderGeometry args={[0.55, 0.55, 1.8, 10, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#b89867" roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
          {/* Boatman silhouette */}
          <mesh position={[0, 0.65, 1.25]}>
            <capsuleGeometry args={[0.16, 0.55, 4, 8]} />
            <meshStandardMaterial color={spec.direction === 1 ? "#e0e7ff" : "#fde68a"} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
