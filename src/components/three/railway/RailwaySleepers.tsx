import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { RailwayRouteData } from "../route/railwayRoute";
import { SLEEPER_HEIGHT } from "../train/trainConstants";

interface RailwaySleepersProps {
  route: RailwayRouteData;
  spacing?: number;
}

/**
 * Instanced concrete railway sleepers aligned to spline arc-length intervals.
 */
export function RailwaySleepers({ route, spacing = 0.72 }: RailwaySleepersProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = Math.floor(route.totalLength / spacing);

  const sleeperGeom = useMemo(() => new THREE.BoxGeometry(2.55, SLEEPER_HEIGHT, 0.24), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    const basis = new THREE.Matrix4();
    const quat = new THREE.Quaternion();

    for (let i = 0; i < count; i++) {
      const dist = i * spacing;
      const sample = route.getSampleAtDistance(dist);

      basis.makeBasis(sample.right, sample.up, sample.tangent);
      quat.setFromRotationMatrix(basis);

      dummy.position.copy(sample.position).addScaledVector(sample.up, SLEEPER_HEIGHT * 0.5 + 0.02);
      dummy.quaternion.copy(quat);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [route, count, spacing]);

  useEffect(() => {
    return () => {
      sleeperGeom.dispose();
    };
  }, [sleeperGeom]);

  return (
    <instancedMesh
      ref={meshRef}
      name="railway-sleepers"
      args={[sleeperGeom, undefined, count]}
      receiveShadow
    >
      <meshStandardMaterial color="#969aa1" roughness={0.88} metalness={0.05} />
    </instancedMesh>
  );
}
