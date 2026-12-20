import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { RailwayRouteData } from "../route/railwayRoute";
import {
  RAIL_HALF_GAUGE,
  RAIL_TOP_Y,
  SLEEPER_HEIGHT,
} from "../train/trainConstants";

interface RailwayRailsProps {
  route: RailwayRouteData;
  segments?: number;
}

/**
 * Generates a continuous swept steel rail BufferGeometry offset laterally by `lateralX`.
 */
function buildSweptRailGeometry(
  route: RailwayRouteData,
  lateralX: number,
  segments: number
): THREE.BufferGeometry {
  // Stylized I-rail cross-section ordered CCW around +Z
  const footY = SLEEPER_HEIGHT;
  const webBotY = SLEEPER_HEIGHT + 0.028;
  const headBotY = RAIL_TOP_Y - 0.044;
  const topY = RAIL_TOP_Y;

  const profile: Array<[number, number]> = [
    [0.072, footY],
    [0.072, webBotY],
    [0.015, webBotY + 0.012],
    [0.015, headBotY],
    [0.036, headBotY + 0.008],
    [0.036, topY],
    [-0.036, topY],
    [-0.036, headBotY + 0.008],
    [-0.015, headBotY],
    [-0.015, webBotY + 0.012],
    [-0.072, webBotY],
    [-0.072, footY],
  ];

  const ringCount = profile.length;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const dist = (i / segments) * route.totalLength;
    const sample = route.getSampleAtDistance(dist);

    for (let k = 0; k < ringCount; k++) {
      const px = lateralX + profile[k][0];
      const py = profile[k][1];
      positions.push(
        sample.position.x + sample.right.x * px + sample.up.x * py,
        sample.position.y + sample.right.y * px + sample.up.y * py,
        sample.position.z + sample.right.z * px + sample.up.z * py
      );
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let k = 0; k < ringCount; k++) {
      const nextK = (k + 1) % ringCount;
      const a = i * ringCount + k;
      const b = (i + 1) * ringCount + k;
      const c = (i + 1) * ringCount + nextK;
      const d = i * ringCount + nextK;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Twin parallel steel rails generated directly from the spline route.
 */
export function RailwayRails({ route, segments = 1500 }: RailwayRailsProps) {
  const effectiveSegments = Math.max(segments, Math.round(route.totalLength / 3.0));
  const { leftRailGeom, rightRailGeom } = useMemo(() => {
    return {
      leftRailGeom: buildSweptRailGeometry(route, -RAIL_HALF_GAUGE, effectiveSegments),
      rightRailGeom: buildSweptRailGeometry(route, RAIL_HALF_GAUGE, effectiveSegments),
    };
  }, [route, effectiveSegments]);

  useEffect(() => {
    return () => {
      leftRailGeom.dispose();
      rightRailGeom.dispose();
    };
  }, [leftRailGeom, rightRailGeom]);

  return (
    <group name="railway-rails">
      <mesh geometry={leftRailGeom} receiveShadow>
        <meshStandardMaterial color="#adb5c2" roughness={0.26} metalness={0.88} />
      </mesh>
      <mesh geometry={rightRailGeom} receiveShadow>
        <meshStandardMaterial color="#adb5c2" roughness={0.26} metalness={0.88} />
      </mesh>
    </group>
  );
}
