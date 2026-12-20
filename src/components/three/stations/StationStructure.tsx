import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { buildStationArchCurve, type StationArchitectureConfig } from "./stationConfig";

interface StationStructureProps {
  config: StationArchitectureConfig;
}

function createTricolorFlagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#ff9933";
  ctx.fillRect(0, 0, 256, 54);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 54, 256, 52);
  ctx.fillStyle = "#138808";
  ctx.fillRect(0, 106, 256, 54);

  // Subtle navy wheel emblem
  ctx.strokeStyle = "#000080";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 80, 18, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Architectural steel arches, outer structural columns, longitudinal purlins,
 * modern station entrance pavilion, and subtle waving Indian tricolor flags.
 */
export function StationStructure({ config }: StationStructureProps) {
  const {
    platformWidth,
    platformSide,
    canopyLength,
    canopyOffsetZ,
    accentPrimary,
    accentSecondary,
    archColor,
    concourseWallColor,
    elevationOffset,
    architecturalStyle,
    hasFlagpoles,
  } = config;
  const outerEdgeSign = platformSide;
  const isHeritage = architecturalStyle === "heritage-modern";
  const isAcademic = architecturalStyle === "tech-campus";
  const isViaductStation = elevationOffset > 0.25;
  const baseDrop = isViaductStation ? elevationOffset + 2.2 : 0.6;
  const archRef = useRef<THREE.InstancedMesh>(null);
  const purlinRef = useRef<THREE.InstancedMesh>(null);
  const pedestalRef = useRef<THREE.InstancedMesh>(null);
  const flagRefs = useRef<Array<THREE.Mesh | null>>([]);

  const bayCount = 8;
  const baySpacing = canopyLength / bayCount;
  const outerColX = outerEdgeSign * (platformWidth * 0.5 - 0.55);

  const archCurve = useMemo(() => buildStationArchCurve(config), [config]);
  const flagTexture = useMemo(() => createTricolorFlagTexture(), []);

  const { archGeom, purlinGeom, pedestalGeom, flagGeom } = useMemo(() => {
    // Sculpted tubular steel arch rib
    const arch = new THREE.TubeGeometry(archCurve, 28, 0.22, 8, false);
    const purlin = new THREE.CylinderGeometry(0.065, 0.065, canopyLength, 6);
    purlin.rotateX(Math.PI * 0.5);
    const pedestal = new THREE.BoxGeometry(0.76, 0.6, 0.76);
    const flag = new THREE.PlaneGeometry(4.2, 2.7, 10, 4);
    flag.translate(2.1, 0, 0);

    return { archGeom: arch, purlinGeom: purlin, pedestalGeom: pedestal, flagGeom: flag };
  }, [archCurve, canopyLength]);

  const archZPositions = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i <= bayCount; i++) {
      arr.push(canopyOffsetZ - canopyLength * 0.5 + i * baySpacing);
    }
    return arr;
  }, [bayCount, canopyLength, canopyOffsetZ, baySpacing]);

  const purlinPoints = useMemo(() => {
    const ts = [0.24, 0.42, 0.60, 0.78, 0.94];
    return ts.map((t) => archCurve.getPointAt(t));
  }, [archCurve]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (archRef.current) {
      archZPositions.forEach((zPos, i) => {
        dummy.position.set(0, 0, zPos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        archRef.current!.setMatrixAt(i, dummy.matrix);
      });
      archRef.current.instanceMatrix.needsUpdate = true;
    }

    if (purlinRef.current) {
      purlinPoints.forEach((pt, i) => {
        dummy.position.set(pt.x, pt.y - 0.12, canopyOffsetZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        purlinRef.current!.setMatrixAt(i, dummy.matrix);
      });
      purlinRef.current.instanceMatrix.needsUpdate = true;
    }
    if (pedestalRef.current) {
      archZPositions.forEach((zPos, i) => {
        dummy.position.set(outerColX, 1.38, zPos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pedestalRef.current!.setMatrixAt(i, dummy.matrix);
      });
      pedestalRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [archZPositions, purlinPoints, canopyOffsetZ, outerColX]);

  useEffect(() => {
    return () => {
      archGeom.dispose();
      purlinGeom.dispose();
      pedestalGeom.dispose();
      flagGeom.dispose();
      flagTexture.dispose();
    };
  }, [archGeom, purlinGeom, pedestalGeom, flagGeom, flagTexture]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    flagRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      mesh.rotation.y = Math.sin(t * 1.8 + idx) * 0.16;
    });
  });

  // Entrance pavilion positioned cleanly behind outer landing (clear of TrackingCamera)
  const entranceX = outerEdgeSign * (platformWidth * 0.5 + 4.8);

  return (
    <group name="station-structure">
      {/* Instanced sweeping steel architectural arch ribs */}
      <instancedMesh
        ref={archRef}
        args={[archGeom, undefined, archZPositions.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={archColor} metalness={isHeritage ? 0.35 : 0.55} roughness={0.38} />
      </instancedMesh>

      {/* Instanced longitudinal roof purlins */}
      <instancedMesh ref={purlinRef} args={[purlinGeom, undefined, purlinPoints.length]}>
        <meshStandardMaterial color={isHeritage ? "#7c3f2e" : "#64748b"} metalness={0.62} roughness={0.38} />
      </instancedMesh>

      {/* Instanced concrete / brick-clad pedestals under each arch column */}
      <instancedMesh ref={pedestalRef} args={[pedestalGeom, undefined, archZPositions.length]} castShadow>
        <meshStandardMaterial color={isHeritage ? "#a84a32" : "#94a3b8"} roughness={0.82} />
      </instancedMesh>

      {/* Modern Station Entrance Concourse Pavilion on outer plaza */}
      <group position={[entranceX, 0, -10]}>
        {/* Paved arrival plaza apron (grounded to terrain datum when elevated) */}
        <mesh position={[0, -elevationOffset + 0.04, 0]} receiveShadow>
          <boxGeometry args={[9.2, 0.24, 30]} />
          <meshStandardMaterial color={isHeritage ? "#c6b097" : "#b6bec9"} roughness={0.88} />
        </mesh>

        {/* Grounded substructure / lower concourse hall for elevated or grade stations */}
        {isViaductStation && (
          <mesh position={[outerEdgeSign * 0.9, -baseDrop * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[5.0, baseDrop, 20.4]} />
            <meshStandardMaterial color={isHeritage ? "#b86b4f" : "#94a3b8"} roughness={0.86} />
          </mesh>
        )}

        {/* Main entrance concourse hall */}
        <mesh position={[outerEdgeSign * 0.9, 2.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 5.1, 20]} />
          <meshStandardMaterial color={concourseWallColor} roughness={0.46} metalness={0.08} />
        </mesh>

        {/* Curtain glass entrance facade (track-side & plaza-side) */}
        <mesh position={[-outerEdgeSign * 1.52, 2.4, 0]}>
          <boxGeometry args={[0.12, 3.8, 16.5]} />
          <meshPhysicalMaterial
            color="#1c4a6b"
            roughness={0.12}
            metalness={0.2}
            clearcoat={0.85}
          />
        </mesh>
        <mesh position={[outerEdgeSign * 3.32, 2.35, 0]}>
          <boxGeometry args={[0.12, 3.7, 16.5]} />
          <meshPhysicalMaterial
            color="#1c4a6b"
            roughness={0.12}
            metalness={0.2}
            clearcoat={0.85}
          />
        </mesh>
        {/* Architectural glazing bands on north & south end walls */}
        {([-10.02, 10.02] as const).map((zEnd, idx) => (
          <mesh key={idx} position={[outerEdgeSign * 0.9, 2.75, zEnd]}>
            <boxGeometry args={[3.4, 2.3, 0.12]} />
            <meshPhysicalMaterial
              color="#1c4a6b"
              roughness={0.14}
              metalness={0.2}
              clearcoat={0.8}
            />
          </mesh>
        ))}

        {/* Station-specific architectural facade accents */}
        {isHeritage &&
          ([-7.5, -2.5, 2.5, 7.5] as const).map((zCol, idx) => (
            <mesh key={idx} position={[outerEdgeSign * 3.45, 2.4 - elevationOffset * 0.2, zCol]} castShadow>
              <boxGeometry args={[0.38, 4.9 + elevationOffset * 0.4, 0.55]} />
              <meshStandardMaterial color="#a84a32" roughness={0.8} />
            </mesh>
          ))}

        {isAcademic &&
          ([-6, -2, 2, 6] as const).map((zFin, idx) => (
            <mesh key={idx} position={[outerEdgeSign * 3.48, 2.6, zFin]} castShadow>
              <boxGeometry args={[0.34, 4.6, 0.22]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.38} metalness={0.45} />
            </mesh>
          ))}

        {!isHeritage && !isAcademic &&
          ([-8, 0, 8] as const).map((zCol, idx) => (
            <mesh key={idx} position={[outerEdgeSign * 3.42, 2.55, zCol]} castShadow>
              <cylinderGeometry args={[0.18, 0.2, 5.1, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.28} />
            </mesh>
          ))}

        {/* Sweeping entrance canopy overhang */}
        <mesh position={[0, 5.25, 0]} castShadow>
          <boxGeometry args={[7.4, 0.28, 22]} />
          <meshStandardMaterial color={accentPrimary} roughness={0.38} metalness={0.35} />
        </mesh>

        {/* Subtle secondary fascia accent */}
        <mesh position={[outerEdgeSign * 3.72, 5.25, 0]}>
          <boxGeometry args={[0.08, 0.28, 22]} />
          <meshStandardMaterial color={accentSecondary} roughness={0.4} />
        </mesh>
      </group>

      {/* Background approach / plaza flagpoles with Indian tricolor flags */}
      {hasFlagpoles &&
        (architecturalStyle === "modern-indian"
          ? ([-10, -24] as const).map((zOff, idx) => (
              <group
                key={idx}
                position={[-outerEdgeSign * 26, 0, canopyOffsetZ + canopyLength * 0.5 + zOff]}
              >
                <mesh position={[0, 6.2, 0]}>
                  <cylinderGeometry args={[0.07, 0.11, 12.4, 8]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.3} />
                </mesh>
                <mesh
                  ref={(el) => {
                    flagRefs.current[idx] = el;
                  }}
                  position={[0, 11.1, 0]}
                  geometry={flagGeom}
                >
                  <meshStandardMaterial map={flagTexture} side={THREE.DoubleSide} roughness={0.75} />
                </mesh>
              </group>
            ))
          : (
              <group position={[outerEdgeSign * 15.2, 0, canopyOffsetZ - 26]}>
                <mesh position={[0, 5.8, 0]}>
                  <cylinderGeometry args={[0.065, 0.1, 11.6, 8]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.3} />
                </mesh>
                <mesh
                  ref={(el) => {
                    flagRefs.current[0] = el;
                  }}
                  position={[0, 10.35, 0]}
                  geometry={flagGeom}
                >
                  <meshStandardMaterial map={flagTexture} side={THREE.DoubleSide} roughness={0.75} />
                </mesh>
              </group>
            ))}
    </group>
  );
}
