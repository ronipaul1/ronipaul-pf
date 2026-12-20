import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { StationArchitectureConfig } from "./stationConfig";

interface StationPlatformProps {
  config: StationArchitectureConfig;
}

function createTiledPlatformTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#c7ccd4";
  ctx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 8;
  const cw = size / cols;
  const ch = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = 192 + ((r * 7 + c * 11) % 16) - 8;
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`;
      ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
    }
  }

  ctx.strokeStyle = "rgba(80, 90, 105, 0.25)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= cols; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cw, 0);
    ctx.lineTo(i * cw, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * ch);
    ctx.lineTo(size, i * ch);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 44);
  tex.anisotropy = 8;
  return tex;
}

/**
 * Spacious tiled railway platform aligned to passenger door height (1.12m),
 * featuring granite coping, yellow tactile strip, platform edge markings,
 * outer perimeter fencing, and access staircase.
 */
export function StationPlatform({ config }: StationPlatformProps) {
  const { platformLength, platformWidth, platformSide, accentSecondary, elevationOffset, architecturalStyle } =
    config;
  const deckHeight = 1.12;
  const trackEdgeSign = -platformSide; // Edge facing the railway track
  const outerEdgeSign = platformSide; // Edge facing away from track
  const isHeritage = architecturalStyle === "heritage-modern";
  const isViaductStation = elevationOffset > 0.25;
  const pierDepth = elevationOffset + 2.4;
  const pierZOffsets = useMemo(() => [-56, -34, -12, 12, 34, 56], []);

  const tileTexture = useMemo(() => createTiledPlatformTexture(), []);

  const railPostRef = useRef<THREE.InstancedMesh>(null);
  const railPostGeom = useMemo(() => new THREE.CylinderGeometry(0.032, 0.032, 1.04, 8), []);

  useEffect(() => {
    return () => {
      tileTexture.dispose();
      railPostGeom.dispose();
    };
  }, [tileTexture, railPostGeom]);

  const railPostPositions = useMemo(() => {
    const posts: number[] = [];
    const halfLen = platformLength * 0.5 - 2;
    for (let z = -halfLen; z <= halfLen; z += 4.5) {
      // Leave central 16m entrance landing open for stairs/entrance concourse
      if (Math.abs(z) < 9) continue;
      posts.push(z);
    }
    return posts;
  }, [platformLength]);

  useEffect(() => {
    const mesh = railPostRef.current;
    if (!mesh || railPostPositions.length === 0) return;
    const dummy = new THREE.Object3D();
    railPostPositions.forEach((zPos, idx) => {
      dummy.position.set(0, 0.52, zPos);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [railPostPositions]);

  return (
    <group name="station-platform">
      {/* Grounded concrete substructure */}
      <mesh position={[0, deckHeight * 0.5 - 0.04, 0]} receiveShadow castShadow>
        <boxGeometry args={[platformWidth, deckHeight, platformLength]} />
        <meshStandardMaterial color={isHeritage ? "#b59d8d" : "#8f96a3"} roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Grounded viaduct support piers & cross-head caps for elevated stations */}
      {isViaductStation &&
        pierZOffsets.map((zPos) => (
          <group key={zPos} position={[0, 0, zPos]}>
            {/* Transverse concrete pier cap beneath platform slab */}
            <mesh position={[0, -0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[platformWidth - 0.4, 0.85, 2.4]} />
              <meshStandardMaterial color="#b9c0cb" roughness={0.86} />
            </mesh>
            {/* Twin concrete columns anchored cleanly into valley terrain */}
            {([-platformWidth * 0.28, platformWidth * 0.28] as const).map((xOff, idx) => (
              <mesh key={idx} position={[xOff, -pierDepth * 0.5 - 0.4, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.65, pierDepth, 1.85]} />
                <meshStandardMaterial color="#aeb6c2" roughness={0.88} />
              </mesh>
            ))}
          </group>
        ))}

      {/* Modern tiled upper walking surface */}
      <mesh position={[0, deckHeight + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[platformWidth - 0.7, platformLength - 0.4]} />
        <meshStandardMaterial map={tileTexture} roughness={0.62} metalness={0.08} />
      </mesh>

      {/* Reddish-granite coping band along trackside boarding edge */}
      <mesh
        position={[trackEdgeSign * (platformWidth * 0.5 - 0.24), deckHeight + 0.01, 0]}
        receiveShadow
      >
        <boxGeometry args={[0.48, 0.02, platformLength]} />
        <meshStandardMaterial color="#9c5a4f" roughness={0.75} metalness={0.06} />
      </mesh>

      {/* Yellow tactile warning strip */}
      <mesh position={[trackEdgeSign * (platformWidth * 0.5 - 0.62), deckHeight + 0.012, 0]}>
        <boxGeometry args={[0.26, 0.018, platformLength - 0.8]} />
        <meshStandardMaterial color="#eab308" roughness={0.48} />
      </mesh>

      {/* Crisp white safety setback line */}
      <mesh position={[trackEdgeSign * (platformWidth * 0.5 - 0.92), deckHeight + 0.012, 0]}>
        <boxGeometry args={[0.09, 0.016, platformLength - 1.2]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>

      {/* Subtle teal architectural apron trim along outer platform fascia */}
      <mesh position={[outerEdgeSign * (platformWidth * 0.5 + 0.02), deckHeight - 0.14, 0]}>
        <boxGeometry args={[0.05, 0.18, platformLength]} />
        <meshStandardMaterial color={accentSecondary} roughness={0.45} />
      </mesh>

      {/* Safety fencing along outer platform perimeter (leaving entrance stairs clear) */}
      <group position={[outerEdgeSign * (platformWidth * 0.5 - 0.18), deckHeight, 0]}>
        {/* Upper & mid horizontal stainless rails (split around central entrance gap) */}
        {([-1, 1] as const).map((side) => {
          const segLen = platformLength * 0.5 - 10;
          const centerZ = side * (9.5 + segLen * 0.5);
          return (
            <group key={side} position={[0, 0, centerZ]}>
              <mesh position={[0, 0.98, 0]}>
                <boxGeometry args={[0.05, 0.05, segLen]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.55, 0]}>
                <boxGeometry args={[0.04, 0.04, segLen]} />
                <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.35} />
              </mesh>
            </group>
          );
        })}

        {railPostPositions.length > 0 && (
          <instancedMesh ref={railPostRef} args={[railPostGeom, undefined, railPostPositions.length]}>
            <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
          </instancedMesh>
        )}
      </group>

      {/* Outer access staircase / concourse stair bridge leading to ground plaza */}
      <group position={[outerEdgeSign * (platformWidth * 0.5 + 1.45), 0, 0]}>
        {isViaductStation ? (
          <>
            {/* Elevated sky-bridge connecting platform opening cleanly into the concourse hall */}
            <mesh position={[outerEdgeSign * 1.15, deckHeight * 0.5 - 0.08, 0]} castShadow receiveShadow>
              <boxGeometry args={[3.4, deckHeight, 10.2]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.84} />
            </mesh>
            <mesh position={[outerEdgeSign * 1.15, -pierDepth * 0.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.1, pierDepth, 4.4]} />
              <meshStandardMaterial color="#aeb6c2" roughness={0.88} />
            </mesh>
          </>
        ) : (
          <>
            {[0, 1, 2, 3, 4, 5].map((step) => {
              const stepH = deckHeight / 6;
              const xOffset = outerEdgeSign * (5 - step) * 0.42;
              return (
                <mesh
                  key={step}
                  position={[xOffset, (step + 0.5) * stepH, 0]}
                  receiveShadow
                  castShadow
                >
                  <boxGeometry args={[0.52, stepH, 9.5]} />
                  <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
                </mesh>
              );
            })}
            {/* Stair handrails */}
            {([-4.6, 4.6] as const).map((zSide) => (
              <mesh
                key={zSide}
                position={[outerEdgeSign * 1.1, deckHeight * 0.5 + 0.78, zSide]}
                rotation={[0, 0, -outerEdgeSign * 0.41]}
              >
                <boxGeometry args={[2.9, 0.06, 0.06]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
              </mesh>
            ))}
          </>
        )}
      </group>
    </group>
  );
}
