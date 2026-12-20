import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { RailwayRouteData } from "../route/railwayRoute";
import { BRIDGE_RIVER_CENTER_DIST } from "../config/environmentConfig";
import { PORTFOLIO_STATIONS } from "../route/stationDefinitions";
import { getCenteredPlatformDistance } from "../route/routeUtilities";

interface RailwayBridgeProps {
  route: RailwayRouteData;
}

function createBridgePillarBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#c9ced6";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle Indian tricolor arc at bottom of hero river pier (inspired by reference image)
  const drawArc = (y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(40, y + 36);
    ctx.quadraticCurveTo(256, y - 35, 472, y + 20);
    ctx.lineTo(472, y + 48);
    ctx.quadraticCurveTo(256, y - 6, 40, y + 54);
    ctx.closePath();
    ctx.fill();
  };

  drawArc(340, "#ff9933");
  drawArc(374, "#ffffff");
  drawArc(408, "#138808");

  ctx.fillStyle = "#111827";
  ctx.font = '700 54px "Inter", "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("भारत", 256, 170);
  ctx.font = '600 34px "Space Grotesk", "Inter", sans-serif';
  ctx.fillText("Bullet Train", 256, 232);
  ctx.fillText("Corridor", 256, 276);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Enhances elevated railway viaduct spans with safety parapet railings and
 * decorative river-crossing concrete piers without modifying track alignment.
 */
export function RailwayBridge({ route }: RailwayBridgeProps) {
  const postMeshRef = useRef<THREE.InstancedMesh>(null);
  const badgeTexture = useMemo(() => createBridgePillarBadgeTexture(), []);

  const { railGeoms, postTransforms, heroPiers } = useMemo(() => {
    const isInsideStationPlatformEdge = (distance: number, sideSign: 1 | -1): boolean => {
      for (const st of PORTFOLIO_STATIONS) {
        if (st.platformSide !== sideSign) continue;
        const centerDist = getCenteredPlatformDistance(st.stopDistance, 4);
        if (Math.abs(distance - centerDist) <= st.platformLength * 0.5 + 1.5) {
          return true;
        }
      }
      return false;
    };

    const buildParapetRibbon = (lateralX: number) => {
      const sideSign: 1 | -1 = lateralX >= 0 ? 1 : -1;
      const positions: number[] = [];
      const indices: number[] = [];
      const segs = 320;
      const profile: Array<[number, number]> = [
        [0.06, 0.72],
        [0.06, 0.86],
        [-0.06, 0.86],
        [-0.06, 0.72],
      ];
      let prevOk = false;
      let prevBase = 0;

      for (let i = 0; i <= segs; i++) {
        const d = (i / segs) * Math.min(route.totalLength, 1200);
        const s = route.getSampleAtDistance(d);
        if (s.position.y <= 0.35 || isInsideStationPlatformEdge(d, sideSign)) {
          prevOk = false;
          continue;
        }
        const curBase = positions.length / 3;
        for (let k = 0; k < 4; k++) {
          const px = lateralX + profile[k][0];
          const py = profile[k][1];
          positions.push(
            s.position.x + s.right.x * px + s.up.x * py,
            s.position.y + s.right.y * px + s.up.y * py,
            s.position.z + s.right.z * px + s.up.z * py
          );
        }
        if (prevOk) {
          for (let k = 0; k < 4; k++) {
            const nk = (k + 1) % 4;
            indices.push(prevBase + k, curBase + k, prevBase + nk);
            indices.push(curBase + k, curBase + nk, prevBase + nk);
          }
        }
        prevBase = curBase;
        prevOk = true;
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geom.setIndex(indices);
      geom.computeVertexNormals();
      return geom;
    };

    const leftRail = buildParapetRibbon(-2.62);
    const rightRail = buildParapetRibbon(2.62);

    // Parapet vertical posts every 4m along elevated sections
    const posts: Array<{ pos: THREE.Vector3; quat: THREE.Quaternion }> = [];
    const basis = new THREE.Matrix4();
    for (let d = 240; d < 1160; d += 4.5) {
      const s = route.getSampleAtDistance(d);
      if (s.position.y <= 0.35) continue;
      basis.makeBasis(s.right, s.up, s.tangent);
      const quat = new THREE.Quaternion().setFromRotationMatrix(basis);
      for (const side of [-1, 1] as const) {
        if (isInsideStationPlatformEdge(d, side)) continue;
        posts.push({
          pos: s.position
            .clone()
            .addScaledVector(s.right, side * 2.62)
            .addScaledVector(s.up, 0.36),
          quat,
        });
      }
    }

    // Two featured river-crossing piers flanking the river span
    const featured = [BRIDGE_RIVER_CENTER_DIST - 28, BRIDGE_RIVER_CENTER_DIST + 28].map((d) => {
      const s = route.getSampleAtDistance(d);
      const rotY = Math.atan2(s.tangent.x, s.tangent.z);
      return {
        pos: s.position.clone(),
        rotY,
        height: s.position.y + 1.8,
      };
    });

    return {
      railGeoms: [leftRail, rightRail],
      postTransforms: posts,
      heroPiers: featured,
    };
  }, [route]);

  const postGeom = useMemo(() => new THREE.BoxGeometry(0.08, 0.85, 0.08), []);

  useEffect(() => {
    const mesh = postMeshRef.current;
    if (!mesh || postTransforms.length === 0) return;
    const dummy = new THREE.Object3D();
    postTransforms.forEach((p, idx) => {
      dummy.position.copy(p.pos);
      dummy.quaternion.copy(p.quat);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [postTransforms]);

  useEffect(() => {
    return () => {
      badgeTexture.dispose();
      postGeom.dispose();
      railGeoms.forEach((g) => g.dispose());
    };
  }, [badgeTexture, postGeom, railGeoms]);

  return (
    <group name="railway-bridge-details">
      {railGeoms.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#64748b" roughness={0.55} metalness={0.45} />
        </mesh>
      ))}

      {postTransforms.length > 0 && (
        <instancedMesh ref={postMeshRef} args={[postGeom, undefined, postTransforms.length]}>
          <meshStandardMaterial color="#475569" roughness={0.55} metalness={0.5} />
        </instancedMesh>
      )}

      {/* Featured concrete river piers with Bullet Train Corridor motif */}
      {heroPiers.map((pier, idx) => (
        <group
          key={idx}
          position={[pier.pos.x, pier.pos.y - pier.height * 0.5 - 0.52, pier.pos.z]}
          rotation={[0, pier.rotY, 0]}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.75, pier.height, 1.85]} />
            <meshStandardMaterial color="#c6ccd4" roughness={0.84} />
          </mesh>
          <mesh position={[1.385, 0.35, 0]} rotation={[0, Math.PI * 0.5, 0]}>
            <planeGeometry args={[1.65, 2.5]} />
            <meshBasicMaterial map={badgeTexture} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
