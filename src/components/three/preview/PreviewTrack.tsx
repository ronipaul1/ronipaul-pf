import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  RAIL_HALF_GAUGE,
  RAIL_HEIGHT,
  RAIL_TOP_Y,
  SLEEPER_HEIGHT,
} from "../train/trainConstants";

interface PreviewTrackProps {
  length?: number;
}

/**
 * Straight studio railway track section with crushed ballast bed,
 * instanced concrete sleepers, and twin steel rails aligned to RAIL_TOP_Y.
 */
export function PreviewTrack({ length = 160 }: PreviewTrackProps) {
  const sleeperSpacing = 0.62;
  const sleeperCount = Math.floor(length / sleeperSpacing);
  const sleeperRef = useRef<THREE.InstancedMesh>(null);

  const { sleeperGeom, railHeadGeom, railWebGeom, railFootGeom, ballastGeom } = useMemo(() => {
    const sleeper = new THREE.BoxGeometry(2.55, SLEEPER_HEIGHT, 0.24);
    const head = new THREE.BoxGeometry(0.072, 0.045, length);
    const web = new THREE.BoxGeometry(0.024, RAIL_HEIGHT - 0.075, length);
    const foot = new THREE.BoxGeometry(0.145, 0.03, length);
    const ballast = new THREE.CylinderGeometry(1.75, 2.55, 0.08, 4, 1);
    ballast.rotateY(Math.PI / 4);
    ballast.scale(1.0, 1.0, length / 3.6);

    return {
      sleeperGeom: sleeper,
      railHeadGeom: head,
      railWebGeom: web,
      railFootGeom: foot,
      ballastGeom: ballast,
    };
  }, [length]);

  useEffect(() => {
    const mesh = sleeperRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const startZ = -((sleeperCount - 1) * sleeperSpacing) / 2;
    for (let i = 0; i < sleeperCount; i++) {
      dummy.position.set(0, SLEEPER_HEIGHT * 0.5 + 0.02, startZ + i * sleeperSpacing);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [sleeperCount, sleeperSpacing]);

  useEffect(() => {
    return () => {
      sleeperGeom.dispose();
      railHeadGeom.dispose();
      railWebGeom.dispose();
      railFootGeom.dispose();
      ballastGeom.dispose();
    };
  }, [sleeperGeom, railHeadGeom, railWebGeom, railFootGeom, ballastGeom]);

  return (
    <group name="preview-track">
      {/* Compact crushed ballast bed */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[3.4, 0.04, length]} />
        <meshStandardMaterial color="#585d66" roughness={0.95} metalness={0.02} />
      </mesh>

      {/* Instanced concrete sleepers */}
      <instancedMesh
        ref={sleeperRef}
        args={[sleeperGeom, undefined, sleeperCount]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color="#969aa1" roughness={0.88} metalness={0.05} />
      </instancedMesh>

      {/* Twin steel rails (top exactly at RAIL_TOP_Y) */}
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * RAIL_HALF_GAUGE, 0, 0]}>
          {/* Rail foot */}
          <mesh position={[0, SLEEPER_HEIGHT + 0.015, 0]} geometry={railFootGeom}>
            <meshStandardMaterial color="#4a4e57" roughness={0.6} metalness={0.75} />
          </mesh>
          {/* Rail web */}
          <mesh
            position={[0, SLEEPER_HEIGHT + 0.03 + (RAIL_HEIGHT - 0.075) * 0.5, 0]}
            geometry={railWebGeom}
          >
            <meshStandardMaterial color="#4a4e57" roughness={0.6} metalness={0.75} />
          </mesh>
          {/* Polished steel rail head */}
          <mesh position={[0, RAIL_TOP_Y - 0.0225, 0]} geometry={railHeadGeom} receiveShadow>
            <meshStandardMaterial color="#aeb6c4" roughness={0.24} metalness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
