import { useEffect, useMemo } from "react";
import * as THREE from "three";

export interface ProjectKioskConfig {
  projectId: string;
  slotNumber: string;
  projectName?: string;
  previewImageUrl?: string;
  hasInteractiveHotspot?: boolean;
  accentColor?: string;
  frameColor?: string;
  onSelectProject?: (projectId: string) => void;
}

interface ProjectExhibitionKioskProps {
  config: ProjectKioskConfig;
  position: [number, number, number];
  rotationY?: number;
}

function createShowcaseSurfaceTexture(
  slotNumber: string,
  projectName?: string,
  accentColor = "#0f766e"
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;

  // Crisp neutral architectural gallery board (reserved for Phase 6+ project media)
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = "#092654";
  ctx.fillRect(0, 0, 512, 54);
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 54, 512, 8);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = '700 22px "JetBrains Mono", "Inter", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`SHOWCASE PAVILION · ${slotNumber}`, 26, 27);

  // Subtle architectural border inside reserved empty media screen
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 82, 464, 212);

  ctx.fillStyle = "#334155";
  ctx.font = '700 30px "Space Grotesk", "Inter", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(projectName ? projectName : `Project Bay ${slotNumber}`, 256, 174);

  ctx.fillStyle = "#64748b";
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(projectName ? "INTERACTIVE EXHIBITION READY" : "RESERVED EXHIBITION SLOT", 256, 218);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Reusable architectural project showcase pavilion kiosk for Innovation Junction.
 * Supports configurable project identifiers, optional project name/preview slots,
 * future interactive hotspots, and distinct appearance tokens.
 */
export function ProjectExhibitionKiosk({
  config,
  position,
  rotationY = 0,
}: ProjectExhibitionKioskProps) {
  const {
    projectId,
    slotNumber,
    projectName,
    hasInteractiveHotspot = false,
    accentColor = "#0f766e",
    frameColor = "#1e293b",
    onSelectProject,
  } = config;

  const surfaceTex = useMemo(
    () => createShowcaseSurfaceTexture(slotNumber, projectName, accentColor),
    [slotNumber, projectName, accentColor]
  );

  useEffect(() => {
    return () => surfaceTex.dispose();
  }, [surfaceTex]);

  const handleInteract = onSelectProject ? () => onSelectProject(projectId) : undefined;

  return (
    <group
      name={`project-exhibition-kiosk-${projectId}`}
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={handleInteract}
    >
      {/* Stone/Concrete Exhibition Plinth */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.6, 0.28, 4.4]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.82} />
      </mesh>

      {/* Corner Steel Structural Posts */}
      {([
        [-2.0, -1.9],
        [2.0, -1.9],
        [-2.0, 1.9],
        [2.0, 1.9],
      ] as const).map(([px, pz], idx) => (
        <mesh key={idx} position={[px, 1.68, pz]} castShadow>
          <boxGeometry args={[0.16, 3.05, 0.16]} />
          <meshStandardMaterial color={frameColor} metalness={0.55} roughness={0.35} />
        </mesh>
      ))}

      {/* Glazed Partition Backing & Side Showcase Fin */}
      <mesh position={[0, 1.6, 1.85]}>
        <boxGeometry args={[3.9, 2.8, 0.1]} />
        <meshPhysicalMaterial color="#1d4f6e" roughness={0.14} metalness={0.2} clearcoat={0.8} transparent opacity={0.42} />
      </mesh>

      {/* Flat Overhanging Pavilion Canopy Roof */}
      <mesh position={[0, 3.28, 0]} castShadow>
        <boxGeometry args={[5.1, 0.24, 4.9]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.22} />
      </mesh>
      {/* Warm Wood Acoustic Soffit Underside */}
      <mesh position={[0, 3.14, 0]}>
        <boxGeometry args={[4.7, 0.06, 4.5]} />
        <meshStandardMaterial color="#c89b6c" roughness={0.75} />
      </mesh>
      {/* Subtle Accent Trim along Roof Edge */}
      <mesh position={[0, 3.28, -2.47]}>
        <boxGeometry args={[5.1, 0.24, 0.06]} />
        <meshStandardMaterial color={accentColor} roughness={0.4} />
      </mesh>

      {/* Central Double-Sided Architectural Showcase Display Totem */}
      <group position={[0, 1.55, 0]}>
        <mesh castShadow>
          <boxGeometry args={[3.15, 2.0, 0.22]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0, -0.12]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.95, 1.84]} />
          <meshBasicMaterial map={surfaceTex} />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <planeGeometry args={[2.95, 1.84]} />
          <meshBasicMaterial map={surfaceTex} />
        </mesh>
      </group>

      {/* Optional Interactive Hotspot Plinth Marker for Future Project Panel Integration */}
      {hasInteractiveHotspot && (
        <mesh position={[0, 0.3, -1.65]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.26, 0.36, 20]} />
          <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.45} />
        </mesh>
      )}
    </group>
  );
}
