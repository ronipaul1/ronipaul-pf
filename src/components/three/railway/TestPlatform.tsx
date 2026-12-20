import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { RailwayRouteData } from "../route/railwayRoute";
import { getCenteredPlatformDistance } from "../route/routeUtilities";
import type { StationStopDefinition } from "../route/stationDefinitions";

interface TestPlatformProps {
  station: StationStopDefinition;
  route: RailwayRouteData;
  coachCount: number;
  isActiveStop?: boolean;
}

function createSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  accentColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 22, canvas.height);
  ctx.fillRect(0, canvas.height - 10, canvas.width, 10);

  ctx.fillStyle = "#ffffff";
  ctx.font = '700 54px "Space Grotesk", "Inter", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, canvas.width * 0.5 + 8, 76);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = '500 30px "JetBrains Mono", "Inter", monospace';
  ctx.fillText(subtitle, canvas.width * 0.5 + 8, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createStopMarkerTexture(code: string, bgColor: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

  ctx.fillStyle = "#ffffff";
  ctx.font = '700 40px "JetBrains Mono", "Inter", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${code}`, canvas.width * 0.5, 48);

  ctx.fillStyle = "#fde047";
  ctx.font = '700 26px "JetBrains Mono", "Inter", monospace';
  ctx.fillText("STOP", canvas.width * 0.5, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Minimal Phase 3 placeholder station platform aligned to straight track sections,
 * sized so the complete bullet train consist fits cleanly alongside the platform.
 */
export function TestPlatform({
  station,
  route,
  coachCount,
  isActiveStop = false,
}: TestPlatformProps) {
  const { position, quaternion, signboardPos } = useMemo(() => {
    const centerDist = getCenteredPlatformDistance(station.stopDistance, coachCount);
    const sample = route.getSampleAtDistance(centerDist);

    const basis = new THREE.Matrix4().makeBasis(sample.right, sample.up, sample.tangent);
    const quat = new THREE.Quaternion().setFromRotationMatrix(basis);

    const platformWidth = 5.4;
    // Train max half-width = 1.58m; platform inner edge at 1.76m leaves clean 18cm clearance
    const lateralCenter = station.platformSide * (1.76 + platformWidth * 0.5);
    const pos = sample.position.clone().addScaledVector(sample.right, lateralCenter);

    // Front stop marker signboard positioned on the concrete platform beside the nose tip
    const stopSample = route.getSampleAtDistance(station.stopDistance + 14.5);
    const signPos = stopSample.position
      .clone()
      .addScaledVector(stopSample.right, station.platformSide * 3.15);

    return { position: pos, quaternion: quat, signboardPos: signPos };
  }, [station, route, coachCount]);

  const bgColor = isActiveStop ? "#0c8b82" : "#092654";
  const accentColor = isActiveStop ? "#ffb627" : "#0c8b82";

  const { boardTexture, stopTexture } = useMemo(() => {
    return {
      boardTexture: createSignTexture(station.name, station.subtitle, bgColor, accentColor),
      stopTexture: createStopMarkerTexture(station.code, bgColor),
    };
  }, [station.name, station.subtitle, station.code, bgColor, accentColor]);

  useEffect(() => {
    return () => {
      boardTexture.dispose();
      stopTexture.dispose();
    };
  }, [boardTexture, stopTexture]);

  const deckHeight = 1.12;
  const deckWidth = 5.4;
  const edgeSign = -station.platformSide; // Edge facing the track

  return (
    <group name={`test-platform-${station.id}`}>
      <group position={position} quaternion={quaternion}>
        {/* Main concrete platform deck */}
        <mesh position={[0, deckHeight * 0.5, 0]} receiveShadow>
          <boxGeometry args={[deckWidth, deckHeight, station.platformLength]} />
          <meshStandardMaterial color="#b4bac4" roughness={0.88} metalness={0.04} />
        </mesh>

        {/* Yellow tactile safety strip along trackside edge */}
        <mesh position={[edgeSign * (deckWidth * 0.5 - 0.24), deckHeight + 0.008, 0]}>
          <boxGeometry args={[0.22, 0.016, station.platformLength - 1.5]} />
          <meshStandardMaterial color="#eab308" roughness={0.55} />
        </mesh>

        {/* Minimal central shelter canopy for clear visual landmarking */}
        <mesh position={[0, deckHeight + 3.25, 0]}>
          <boxGeometry args={[3.6, 0.14, 34]} />
          <meshStandardMaterial color="#273244" roughness={0.5} metalness={0.45} />
        </mesh>
        {([-13, 0, 13] as const).map((zOff) => (
          <mesh key={zOff} position={[station.platformSide * 0.85, deckHeight + 1.6, zOff]}>
            <cylinderGeometry args={[0.11, 0.12, 3.2, 8]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.65} />
          </mesh>
        ))}

        {/* Double-sided Platform Name Board mounted on canopy */}
        <group position={[0, deckHeight + 3.95, 0]} rotation={[0, Math.PI * 0.5, 0]}>
          <mesh>
            <boxGeometry args={[9.4, 1.25, 0.16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.085]}>
            <planeGeometry args={[9.2, 1.15]} />
            <meshBasicMaterial map={boardTexture} />
          </mesh>
          <mesh position={[0, 0, -0.085]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[9.2, 1.15]} />
            <meshBasicMaterial map={boardTexture} />
          </mesh>
        </group>
      </group>

      {/* Double-sided Trackside Front Stop Alignment Marker */}
      <group position={signboardPos} quaternion={quaternion}>
        <mesh position={[0, 1.2, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 2.4, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.45, 0]}>
          <boxGeometry args={[1.5, 0.75, 0.1]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} />
        </mesh>
        <mesh position={[0, 2.45, 0.055]}>
          <planeGeometry args={[1.42, 0.68]} />
          <meshBasicMaterial map={stopTexture} />
        </mesh>
        <mesh position={[0, 2.45, -0.055]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.42, 0.68]} />
          <meshBasicMaterial map={stopTexture} />
        </mesh>
      </group>
    </group>
  );
}
