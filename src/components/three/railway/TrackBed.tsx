import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { RailwayRouteData } from "../route/railwayRoute";

interface TrackBedProps {
  route: RailwayRouteData;
}

/**
 * Swept cross-section utility for building continuous track bed & viaduct prisms
 * along the arc-length parameterized route.
 */
function buildSweptProfileGeometry(
  route: RailwayRouteData,
  profile2D: Array<[number, number]>,
  segments: number,
  filterFn?: (y: number) => boolean
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const ringCount = profile2D.length;

  let prevIncluded = false;
  let ringIndexBase = 0;

  for (let i = 0; i <= segments; i++) {
    const dist = (i / segments) * route.totalLength;
    const sample = route.getSampleAtDistance(dist);
    const included = filterFn ? filterFn(sample.position.y) : true;

    if (!included) {
      prevIncluded = false;
      continue;
    }

    const currentRingBase = positions.length / 3;
    for (let k = 0; k < ringCount; k++) {
      const [px, py] = profile2D[k];
      const vx = sample.position.x + sample.right.x * px + sample.up.x * py;
      const vy = sample.position.y + sample.right.y * px + sample.up.y * py;
      const vz = sample.position.z + sample.right.z * px + sample.up.z * py;
      positions.push(vx, vy, vz);
    }

    if (prevIncluded) {
      for (let k = 0; k < ringCount; k++) {
        const nextK = (k + 1) % ringCount;
        const a = ringIndexBase + k;
        const b = currentRingBase + k;
        const c = currentRingBase + nextK;
        const d = ringIndexBase + nextK;
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    ringIndexBase = currentRingBase;
    prevIncluded = true;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Continuous crushed-granite ballast track bed plus simple elevated concrete viaduct
 * deck and support piers on raised route sections.
 */
export function TrackBed({ route }: TrackBedProps) {
  const pierRef = useRef<THREE.InstancedMesh>(null);

  const { ballastGeom, viaductDeckGeom, pierGeom, pierPlacements } = useMemo(() => {
    // Ballast trapezoid profile ordered CCW around +Z (right-bottom -> right-top -> left-top -> left-bottom)
    const ballastProfile: Array<[number, number]> = [
      [2.55, -0.06],
      [1.72, 0.055],
      [-1.72, 0.055],
      [-2.55, -0.06],
    ];
    const sweepSegs = Math.max(1280, Math.round(route.totalLength / 3.5));
    const ballast = buildSweptProfileGeometry(route, ballastProfile, sweepSegs);

    // Viaduct concrete deck profile (under ballast on elevated spans y > 0.25m)
    const deckProfile: Array<[number, number]> = [
      [2.75, -0.62],
      [2.75, -0.05],
      [-2.75, -0.05],
      [-2.75, -0.62],
    ];
    const deck = buildSweptProfileGeometry(route, deckProfile, sweepSegs, (y) => y > 0.28);

    // Concrete viaduct support piers every 28m where elevation y > 0.55m
    const placements: Array<{ pos: THREE.Vector3; rotY: number; height: number }> = [];
    for (let d = 240; d < 1150; d += 28) {
      const sample = route.getSampleAtDistance(d);
      if (sample.position.y > 0.55) {
        const rotY = Math.atan2(sample.tangent.x, sample.tangent.z);
        placements.push({
          pos: sample.position.clone(),
          rotY,
          height: sample.position.y - 0.52,
        });
      }
    }

    const pier = new THREE.BoxGeometry(2.3, 1, 1.4);

    return {
      ballastGeom: ballast,
      viaductDeckGeom: deck,
      pierGeom: pier,
      pierPlacements: placements,
    };
  }, [route]);

  useEffect(() => {
    const mesh = pierRef.current;
    if (!mesh || pierPlacements.length === 0) return;
    const dummy = new THREE.Object3D();
    pierPlacements.forEach((p, idx) => {
      dummy.position.set(p.pos.x, p.height * 0.5 - 0.05, p.pos.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.set(1, Math.max(0.2, p.height + 0.05), 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [pierPlacements]);

  useEffect(() => {
    return () => {
      ballastGeom.dispose();
      viaductDeckGeom.dispose();
      pierGeom.dispose();
    };
  }, [ballastGeom, viaductDeckGeom, pierGeom]);

  return (
    <group name="track-bed">
      <mesh geometry={ballastGeom} receiveShadow>
        <meshStandardMaterial color="#585d66" roughness={0.95} metalness={0.02} />
      </mesh>

      <mesh geometry={viaductDeckGeom} castShadow receiveShadow>
        <meshStandardMaterial color="#9aa1ab" roughness={0.85} metalness={0.05} />
      </mesh>

      {pierPlacements.length > 0 && (
        <instancedMesh
          ref={pierRef}
          args={[pierGeom, undefined, pierPlacements.length]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#878e98" roughness={0.88} metalness={0.04} />
        </instancedMesh>
      )}
    </group>
  );
}
