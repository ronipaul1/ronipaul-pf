import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { StationArchitectureConfig } from "./stationConfig";

interface StationSignageProps {
  config: StationArchitectureConfig;
  isActiveStop?: boolean;
}

function createMultilingualBoardTexture(options: {
  english: string;
  hindi: string;
  bengali: string;
  platformNumber: string;
  bgColor: string;
  accentColor: string;
}): THREE.CanvasTexture {
  const w = 1024;
  const h = 288;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = options.bgColor;
  ctx.fillRect(0, 0, w, h);

  // Subtle Indian tricolor accent ribbon along top border
  ctx.fillStyle = "#ff9933";
  ctx.fillRect(0, 0, w, 10);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 10, w, 8);
  ctx.fillStyle = "#138808";
  ctx.fillRect(0, 18, w, 10);

  // Platform number badge on left
  ctx.fillStyle = options.accentColor;
  ctx.fillRect(28, 56, 152, 184);
  ctx.fillStyle = "#fde047";
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText("PLATFORM", 104, 108);
  ctx.fillStyle = "#ffffff";
  ctx.font = '700 76px "Space Grotesk", "Inter", sans-serif';
  ctx.fillText(options.platformNumber, 104, 192);

  // Multilingual station names: English + Hindi + Bengali
  ctx.textAlign = "center";
  const textCenterX = 585;

  ctx.fillStyle = "#ffffff";
  ctx.font = '700 66px "Space Grotesk", "Inter", "Segoe UI", sans-serif';
  ctx.fillText(options.english, textCenterX, 106);

  ctx.fillStyle = "#fde68a";
  ctx.font = '600 38px "Nirmala UI", "Noto Sans Devanagari", "Segoe UI", sans-serif';
  ctx.fillText(`${options.hindi}  ·  ${options.bengali}`, textCenterX, 188);

  ctx.fillStyle = "#94a3b8";
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText("RP DEVELOPER EXPRESS CORRIDOR", textCenterX, 246);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createDirectionalSignTexture(label: string, sublabel: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#092654";
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = "#ffb627";
  ctx.fillRect(0, 0, 18, 160);

  ctx.fillStyle = "#ffffff";
  ctx.font = '700 44px "Space Grotesk", "Inter", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(label, 266, 70);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText(sublabel, 266, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOuterFasciaSignTexture(label: string, bgColor: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 1024, 160);

  // Subtle gold/white hairline frame
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 0, 1024, 6);
  ctx.fillRect(0, 154, 1024, 6);

  // Flowing diagonal Indian tricolor corner ribbon on right
  const drawRibbon = (offset: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(860 + offset, 154);
    ctx.quadraticCurveTo(925 + offset, 70, 1024, 18 + offset * 0.45);
    ctx.lineTo(1024, 46 + offset * 0.45);
    ctx.quadraticCurveTo(942 + offset, 90, 892 + offset, 154);
    ctx.closePath();
    ctx.fill();
  };
  drawRibbon(0, "#ff9933");
  drawRibbon(28, "#ffffff");
  drawRibbon(56, "#138808");

  ctx.fillStyle = "#ffffff";
  ctx.font = '700 58px "Space Grotesk", "Inter", "Segoe UI", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 42, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Modular multilingual station signage:
 * - Main station name boards (English, Hindi, Bengali)
 * - Platform number & directional wayfinding totems
 * - Front nose stop marker
 */
export function StationSignage({ config, isActiveStop = false }: StationSignageProps) {
  const {
    stationName,
    hindiName,
    bengaliName,
    platformNumber,
    platformWidth,
    platformLength,
    platformSide,
    canopyOffsetZ,
    accentPrimary,
    accentSecondary,
    outerCanopySignLabel,
  } = config;

  const deckY = 1.12;
  const outerEdgeSign = platformSide;
  const trackEdgeSign = -platformSide;

  const mainBoardTex = useMemo(
    () =>
      createMultilingualBoardTexture({
        english: stationName,
        hindi: hindiName,
        bengali: bengaliName,
        platformNumber,
        bgColor: accentPrimary,
        accentColor: isActiveStop ? accentSecondary : "#133b7a",
      }),
    [stationName, hindiName, bengaliName, platformNumber, accentPrimary, accentSecondary, isActiveStop]
  );

  const wayfindingTex = useMemo(
    () => createDirectionalSignTexture("EXIT  ↗  CONCOURSE", `PF ${platformNumber} · COACHES 1–4`),
    [platformNumber]
  );

  const stopTex = useMemo(
    () => createDirectionalSignTexture(`PF ${platformNumber} STOP`, stationName.toUpperCase()),
    [platformNumber, stationName]
  );

  const outerFasciaTex = useMemo(
    () => (outerCanopySignLabel ? createOuterFasciaSignTexture(outerCanopySignLabel, accentPrimary) : null),
    [outerCanopySignLabel, accentPrimary]
  );

  useEffect(() => {
    return () => {
      mainBoardTex.dispose();
      wayfindingTex.dispose();
      stopTex.dispose();
      outerFasciaTex?.dispose();
    };
  }, [mainBoardTex, wayfindingTex, stopTex, outerFasciaTex]);

  return (
    <group name="station-signage">
      {/* Main Multilingual Station Name Boards along platform spine */}
      {([-28, 12] as const).map((zPos, i) => (
        <group
          key={i}
          position={[outerEdgeSign * 0.65, deckY + 2.85, canopyOffsetZ + zPos]}
          rotation={[0, trackEdgeSign * Math.PI * 0.5, 0]}
        >
          {/* Twin vertical steel posts */}
          {([-2.3, 2.3] as const).map((px) => (
            <mesh key={px} position={[px, -1.45, 0]}>
              <cylinderGeometry args={[0.055, 0.055, 2.9, 8]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
            </mesh>
          ))}

          {/* Double-sided board */}
          <mesh castShadow>
            <boxGeometry args={[5.4, 1.52, 0.16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.085]}>
            <planeGeometry args={[5.25, 1.44]} />
            <meshBasicMaterial map={mainBoardTex} />
          </mesh>
          <mesh position={[0, 0, -0.085]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[5.25, 1.44]} />
            <meshBasicMaterial map={mainBoardTex} />
          </mesh>
        </group>
      ))}

      {/* Entrance Pavilion Header Sign mounted cleanly on outer plaza canopy fascia */}
      <group
        position={[outerEdgeSign * (platformWidth * 0.5 + 8.58), 6.05, -10]}
        rotation={[0, outerEdgeSign * Math.PI * 0.5, 0]}
      >
        <mesh>
          <boxGeometry args={[6.8, 1.85, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.095]}>
          <planeGeometry args={[6.6, 1.75]} />
          <meshBasicMaterial map={mainBoardTex} />
        </mesh>
      </group>

      {/* Directional Wayfinding Totem near central staircase */}
      <group position={[outerEdgeSign * (platformWidth * 0.5 - 1.65), deckY, 0]}>
        <mesh position={[0, 1.4, 0]}>
          <boxGeometry args={[0.14, 2.8, 0.14]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>
        <mesh position={[0, 2.35, 0]} rotation={[0, trackEdgeSign * Math.PI * 0.5, 0]}>
          <boxGeometry args={[2.2, 0.72, 0.12]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[-outerEdgeSign * 0.065, 2.35, 0]} rotation={[0, -outerEdgeSign * Math.PI * 0.5, 0]}>
          <planeGeometry args={[2.12, 0.66]} />
          <meshBasicMaterial map={wayfindingTex} />
        </mesh>
        <mesh position={[outerEdgeSign * 0.065, 2.35, 0]} rotation={[0, outerEdgeSign * Math.PI * 0.5, 0]}>
          <planeGeometry args={[2.12, 0.66]} />
          <meshBasicMaterial map={wayfindingTex} />
        </mesh>
      </group>

      {/* Optional outer canopy fascia nameplate badge (Stations 04–06) */}
      {outerFasciaTex && (
        <group
          position={[outerEdgeSign * (platformWidth * 0.5 - 0.18), 4.65, canopyOffsetZ + 22.5]}
          rotation={[0, outerEdgeSign * Math.PI * 0.5, 0]}
        >
          <mesh castShadow>
            <boxGeometry args={[9.4, 1.38, 0.14]} />
            <meshStandardMaterial color={accentPrimary} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[9.2, 1.28]} />
            <meshBasicMaterial map={outerFasciaTex} />
          </mesh>
          <mesh position={[0, 0, -0.08]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[9.2, 1.28]} />
            <meshBasicMaterial map={outerFasciaTex} />
          </mesh>
        </group>
      )}

      {/* Front Nose Stop Alignment Marker near head of platform */}
      <group position={[trackEdgeSign * (platformWidth * 0.5 - 1.15), deckY, platformLength * 0.5 - 7.5]}>
        <mesh position={[0, 1.15, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 2.3, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>
        <mesh position={[0, 2.25, 0]}>
          <boxGeometry args={[1.85, 0.62, 0.1]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 2.25, 0.056]}>
          <planeGeometry args={[1.76, 0.56]} />
          <meshBasicMaterial map={stopTex} />
        </mesh>
        <mesh position={[0, 2.25, -0.056]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.76, 0.56]} />
          <meshBasicMaterial map={stopTex} />
        </mesh>
      </group>
    </group>
  );
}
