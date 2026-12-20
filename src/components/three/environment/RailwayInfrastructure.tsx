import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { CORRIDOR_CLEARANCE } from "../config/environmentConfig";
import type { RailwayRouteData } from "../route/railwayRoute";
import { PORTFOLIO_STATIONS } from "../route/stationDefinitions";

interface RailwayInfrastructureProps {
  route: RailwayRouteData;
}

/**
 * Overhead catenary masts, cantilever arms, continuous high-speed contact & messenger
 * wires, and station-approach color-light railway signals following the Phase 3 route.
 */
export function RailwayInfrastructure({ route }: RailwayInfrastructureProps) {
  const mastRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const signalPostRef = useRef<THREE.InstancedMesh>(null);
  const signalLightRef = useRef<THREE.InstancedMesh>(null);

  const { mastPlacements, contactWireGeom, messengerWireGeom, signalPlacements } = useMemo(() => {
    const masts: Array<{ pos: THREE.Vector3; quat: THREE.Quaternion; side: 1 | -1 }> = [];
    const basis = new THREE.Matrix4();

    // Place OHE poles on the side opposite each station platform (or -right by default)
    const getMastSide = (d: number): 1 | -1 => {
      for (const st of PORTFOLIO_STATIONS) {
        if (Math.abs(d - (st.stopDistance - 36)) < 82) {
          return (-st.platformSide) as 1 | -1;
        }
      }
      return -1;
    };

    for (let d = 24; d < route.totalLength - 20; d += CORRIDOR_CLEARANCE.oheMastSpacing) {
      const s = route.getSampleAtDistance(d);
      const side = getMastSide(d);
      basis.makeBasis(s.right, s.up, s.tangent);
      const quat = new THREE.Quaternion().setFromRotationMatrix(basis);

      masts.push({
        pos: s.position.clone().addScaledVector(s.right, side * CORRIDOR_CLEARANCE.oheMastLateralOffset),
        quat,
        side,
      });
    }

    // Build continuous closed-loop swept wire tubes along centerline above train clearance
    const buildWire = (heightY: number, radius: number) => {
      const pts: THREE.Vector3[] = [];
      const steps = Math.max(420, Math.round(route.totalLength / 10));
      for (let i = 0; i < steps; i++) {
        const d = (i / steps) * route.totalLength;
        const s = route.getSampleAtDistance(d);
        pts.push(s.position.clone().addScaledVector(s.up, heightY));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      const tubularSegs = Math.max(640, Math.round(route.totalLength / 7.5));
      return new THREE.TubeGeometry(curve, tubularSegs, radius, 5, true);
    };

    const contact = buildWire(CORRIDOR_CLEARANCE.contactWireHeight, 0.022);
    const messenger = buildWire(CORRIDOR_CLEARANCE.messengerWireHeight, 0.018);

    // Trackside green color-light signals ahead of each active station approach
    const signals = PORTFOLIO_STATIONS.map((st) => {
      const d = (st.stopDistance - 155 + route.totalLength) % route.totalLength;
      const s = route.getSampleAtDistance(d);
      basis.makeBasis(s.right, s.up, s.tangent);
      return {
        pos: s.position.clone().addScaledVector(s.right, -2.5),
        quat: new THREE.Quaternion().setFromRotationMatrix(basis),
      };
    });

    return {
      mastPlacements: masts,
      contactWireGeom: contact,
      messengerWireGeom: messenger,
      signalPlacements: signals,
    };
  }, [route]);

  const mastGeom = useMemo(() => new THREE.BoxGeometry(0.18, 6.2, 0.18), []);
  const armGeom = useMemo(() => new THREE.BoxGeometry(2.65, 0.1, 0.1), []);
  const sigPostGeom = useMemo(() => new THREE.CylinderGeometry(0.07, 0.09, 3.8, 8), []);
  const sigHeadGeom = useMemo(() => new THREE.BoxGeometry(0.32, 0.72, 0.25), []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (mastRef.current && armRef.current) {
      mastPlacements.forEach((m, i) => {
        dummy.position.copy(m.pos).setY(m.pos.y + 3.05);
        dummy.quaternion.copy(m.quat);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mastRef.current!.setMatrixAt(i, dummy.matrix);

        // Cantilever arm reaching back over track centerline
        const armOffsetX = -m.side * (CORRIDOR_CLEARANCE.oheMastLateralOffset * 0.52);
        const worldOffset = new THREE.Vector3(armOffsetX, 5.55, 0).applyQuaternion(m.quat);
        dummy.position.copy(m.pos).add(worldOffset);
        dummy.quaternion.copy(m.quat);
        dummy.updateMatrix();
        armRef.current!.setMatrixAt(i, dummy.matrix);
      });
      mastRef.current.instanceMatrix.needsUpdate = true;
      armRef.current.instanceMatrix.needsUpdate = true;
    }

    if (signalPostRef.current && signalLightRef.current) {
      signalPlacements.forEach((sig, i) => {
        dummy.position.copy(sig.pos).setY(sig.pos.y + 1.9);
        dummy.quaternion.copy(sig.quat);
        dummy.updateMatrix();
        signalPostRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.copy(sig.pos).setY(sig.pos.y + 3.85);
        dummy.updateMatrix();
        signalLightRef.current!.setMatrixAt(i, dummy.matrix);
      });
      signalPostRef.current.instanceMatrix.needsUpdate = true;
      signalLightRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [mastPlacements, signalPlacements]);

  useEffect(() => {
    return () => {
      mastGeom.dispose();
      armGeom.dispose();
      sigPostGeom.dispose();
      sigHeadGeom.dispose();
      contactWireGeom.dispose();
      messengerWireGeom.dispose();
    };
  }, [mastGeom, armGeom, sigPostGeom, sigHeadGeom, contactWireGeom, messengerWireGeom]);

  return (
    <group name="railway-ohe-infrastructure">
      {/* OHE Steel Masts & Cantilever Arms */}
      <instancedMesh ref={mastRef} args={[mastGeom, undefined, mastPlacements.length]} castShadow>
        <meshStandardMaterial color="#58616e" metalness={0.7} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={armRef} args={[armGeom, undefined, mastPlacements.length]}>
        <meshStandardMaterial color="#6e7887" metalness={0.75} roughness={0.35} />
      </instancedMesh>

      {/* Overhead Contact & Catenary Messenger Wires */}
      <mesh geometry={contactWireGeom}>
        <meshStandardMaterial color="#272b33" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh geometry={messengerWireGeom}>
        <meshStandardMaterial color="#363c47" metalness={0.6} roughness={0.45} />
      </mesh>

      {/* Trackside Color-Light Signals */}
      <instancedMesh ref={signalPostRef} args={[sigPostGeom, undefined, signalPlacements.length]}>
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={signalLightRef} args={[sigHeadGeom, undefined, signalPlacements.length]}>
        <meshStandardMaterial color="#111827" emissive="#22c55e" emissiveIntensity={1.1} />
      </instancedMesh>
    </group>
  );
}
