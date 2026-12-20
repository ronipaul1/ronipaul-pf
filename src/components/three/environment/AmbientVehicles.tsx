import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { RailwayRouteData } from "../route/railwayRoute";
import { getUrbanAvenueCurve } from "./terrainMath";

type VehicleKind = "auto" | "car" | "bus" | "truck";

interface VehicleSpec {
  kind: VehicleKind;
  offsetT: number;
  speed: number;
  direction: 1 | -1; // Left-hand traffic: stays on -right side relative to direction
  color: string;
}

const VEHICLES: VehicleSpec[] = [
  { kind: "auto", offsetT: 0.08, speed: 0.022, direction: 1, color: "#15803d" },
  { kind: "car", offsetT: 0.24, speed: 0.032, direction: 1, color: "#e2e8f0" },
  { kind: "bus", offsetT: 0.45, speed: 0.020, direction: 1, color: "#dc2626" },
  { kind: "auto", offsetT: 0.68, speed: 0.024, direction: 1, color: "#16a34a" },
  { kind: "car", offsetT: 0.85, speed: 0.034, direction: 1, color: "#3b82f6" },
  { kind: "truck", offsetT: 0.18, speed: 0.019, direction: -1, color: "#d97706" },
  { kind: "auto", offsetT: 0.39, speed: 0.023, direction: -1, color: "#15803d" },
  { kind: "car", offsetT: 0.58, speed: 0.031, direction: -1, color: "#64748b" },
  { kind: "bus", offsetT: 0.77, speed: 0.021, direction: -1, color: "#0284c7" },
];

function VehicleMesh({ kind, color }: { kind: VehicleKind; color: string }) {
  if (kind === "auto") {
    // Classic Indian yellow-and-green auto-rickshaw
    return (
      <group>
        <mesh position={[0, 0.52, 0]} castShadow>
          <boxGeometry args={[1.32, 0.62, 2.35]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.12, -0.1]} castShadow>
          <boxGeometry args={[1.26, 0.68, 1.85]} />
          <meshStandardMaterial color="#facc15" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.48, -0.1]}>
          <boxGeometry args={[1.28, 0.08, 1.9]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.05, 0.88]}>
          <boxGeometry args={[1.05, 0.45, 0.08]} />
          <meshStandardMaterial color="#0f172a" roughness={0.15} />
        </mesh>
      </group>
    );
  }

  if (kind === "bus") {
    return (
      <group>
        <mesh position={[0, 1.55, 0]} castShadow>
          <boxGeometry args={[2.45, 2.45, 8.8]} />
          <meshStandardMaterial color={color} roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.95, 0]}>
          <boxGeometry args={[2.48, 0.82, 8.1]} />
          <meshStandardMaterial color="#0f172a" roughness={0.15} />
        </mesh>
      </group>
    );
  }

  if (kind === "truck") {
    return (
      <group>
        <mesh position={[0, 1.15, 2.1]} castShadow>
          <boxGeometry args={[2.2, 1.75, 1.8]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.45, -1.1]} castShadow>
          <boxGeometry args={[2.3, 2.2, 4.4]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
        </mesh>
      </group>
    );
  }

  // Sedan / hatchback car
  return (
    <group>
      <mesh position={[0, 0.56, 0]} castShadow>
        <boxGeometry args={[1.76, 0.62, 4.1]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.08, -0.15]} castShadow>
        <boxGeometry args={[1.52, 0.52, 2.1]} />
        <meshStandardMaterial color="#0f172a" roughness={0.15} />
      </mesh>
    </group>
  );
}

/**
 * Ambient left-hand traffic vehicles moving along the Urban/Tech avenue.
 */
export function AmbientVehicles({ route }: { route: RailwayRouteData }) {
  const avenueCurve = useMemo(() => getUrbanAvenueCurve(route), [route]);
  const vehicleRefs = useRef<Array<THREE.Group | null>>([]);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTan = useMemo(() => new THREE.Vector3(), []);
  const tmpRight = useMemo(() => new THREE.Vector3(), []);
  const worldUp = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  useFrame((state) => {
    const tNow = state.clock.elapsedTime;
    for (let i = 0; i < VEHICLES.length; i++) {
      const mesh = vehicleRefs.current[i];
      if (!mesh) continue;
      const v = VEHICLES[i];
      const rawT = v.offsetT + tNow * v.speed * v.direction;
      const t = ((rawT % 0.94) + 0.94) % 0.94 + 0.03;

      avenueCurve.getPointAt(t, tmpPos);
      avenueCurve.getTangentAt(t, tmpTan).normalize();
      tmpRight.crossVectors(worldUp, tmpTan).normalize();

      // Left-hand traffic: stay on left side relative to travel direction
      // Forward (+1): left is -tmpRight; Reverse (-1): left is +tmpRight
      const laneOffset = -v.direction * 2.1;
      mesh.position
        .copy(tmpPos)
        .addScaledVector(tmpRight, laneOffset);
      mesh.position.y += 0.06;
      mesh.rotation.y = Math.atan2(tmpTan.x * v.direction, tmpTan.z * v.direction);
    }
  });

  return (
    <group name="ambient-indian-vehicles">
      {VEHICLES.map((v, idx) => (
        <group
          key={idx}
          ref={(el) => {
            vehicleRefs.current[idx] = el;
          }}
        >
          <VehicleMesh kind={v.kind} color={v.color} />
        </group>
      ))}
    </group>
  );
}
