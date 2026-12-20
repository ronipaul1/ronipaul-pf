import { useEffect, useMemo } from "react";
import * as THREE from "three";

export interface DepartureBoardProps {
  position: [number, number, number];
  rotationY?: number;
  trainName: string;
  stationName: string;
  platformNumber: string;
  status: string;
  nextStation: string;
  /** Optional terminal arrival message replacing the NEXT row on destination boards */
  arrivalMessage?: string;
}

function createDepartureBoardTexture(props: {
  trainName: string;
  stationName: string;
  platformNumber: string;
  status: string;
  nextStation: string;
  arrivalMessage?: string;
}): THREE.CanvasTexture {
  const w = 1024;
  const h = 448;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Deep navy digital display housing
  ctx.fillStyle = "#08172e";
  ctx.fillRect(0, 0, w, h);

  // Subtle amber top accent header bar
  ctx.fillStyle = "#0f294d";
  ctx.fillRect(0, 0, w, 62);
  ctx.fillStyle = "#ffb627";
  ctx.fillRect(0, 60, w, 4);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = '700 28px "JetBrains Mono", "Inter", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(props.arrivalMessage ? "ARRIVAL INFORMATION" : "DEPARTURE INFORMATION", 34, 32);

  ctx.fillStyle = "#ffb627";
  ctx.textAlign = "right";
  ctx.fillText(`PF ${props.platformNumber}`, w - 34, 32);

  // Stylized bullet train silhouette badge on left panel
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 92, 230, 140);
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.moveTo(64, 182);
  ctx.quadraticCurveTo(96, 134, 154, 134);
  ctx.lineTo(236, 134);
  ctx.lineTo(236, 182);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#08172e";
  ctx.fillRect(142, 144, 78, 18);

  // Data rows (warm amber labels + crisp white/amber values)
  const rows: Array<{ label: string; value: string; highlight?: boolean; compact?: boolean }> = [
    { label: "TRAIN", value: props.trainName, highlight: true },
    { label: "STATION", value: props.stationName },
    { label: "PLATFORM", value: props.platformNumber },
    { label: "STATUS", value: props.status, highlight: true },
    props.arrivalMessage
      ? { label: "MESSAGE", value: props.arrivalMessage, highlight: true, compact: true }
      : { label: "NEXT", value: props.nextStation },
  ];

  const startX = 294;
  let y = 112;
  for (const row of rows) {
    ctx.fillStyle = "#0d2140";
    ctx.fillRect(startX, y - 23, w - startX - 30, 48);

    ctx.textAlign = "left";
    ctx.font = '600 22px "JetBrains Mono", "Inter", monospace';
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(`${row.label}:`, startX + 16, y + 2);

    ctx.font = row.compact
      ? '700 22px "Space Grotesk", "Inter", sans-serif'
      : '700 28px "Space Grotesk", "Inter", sans-serif';
    ctx.fillStyle = row.highlight ? "#ffb627" : "#f8fafc";
    ctx.fillText(row.value, startX + 188, y + 2);
    y += 62;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createClockFaceTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  // Hour tick marks
  ctx.strokeStyle = "#0f172a";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const inner = i % 3 === 0 ? 88 : 98;
    ctx.lineWidth = i % 3 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * inner, 128 + Math.sin(a) * inner);
    ctx.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112);
    ctx.stroke();
  }

  // Hour & minute hands (10:10 classic display)
  ctx.lineCap = "round";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(84, 96);
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(186, 86);
  ctx.stroke();

  ctx.fillStyle = "#b91c1c";
  ctx.beginPath();
  ctx.arc(128, 128, 7, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Suspended double-sided LED departure board and circular analog station clock.
 */
export function DepartureBoard({
  position,
  rotationY = 0,
  trainName,
  stationName,
  platformNumber,
  status,
  nextStation,
  arrivalMessage,
}: DepartureBoardProps) {
  const boardTex = useMemo(
    () =>
      createDepartureBoardTexture({
        trainName,
        stationName,
        platformNumber,
        status,
        nextStation,
        arrivalMessage,
      }),
    [trainName, stationName, platformNumber, status, nextStation, arrivalMessage]
  );

  const clockTex = useMemo(() => createClockFaceTexture(), []);

  useEffect(() => {
    return () => {
      boardTex.dispose();
    };
  }, [boardTex]);

  useEffect(() => {
    return () => {
      clockTex.dispose();
    };
  }, [clockTex]);

  const boardW = 3.7;
  const boardH = 1.65;

  return (
    <group name="station-departure-board" position={position} rotation={[0, rotationY, 0]}>
      {/* Twin ceiling suspension rods reaching up into canopy arch */}
      {([-1.2, 1.2] as const).map((xOff, i) => (
        <mesh key={i} position={[xOff, boardH * 0.5 + 1.25, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 2.5, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
        </mesh>
      ))}

      {/* Sleek metallic display frame */}
      <mesh castShadow>
        <boxGeometry args={[boardW + 0.14, boardH + 0.14, 0.22]} />
        <meshStandardMaterial color="#111827" roughness={0.45} metalness={0.5} />
      </mesh>

      {/* Double-sided crisp LED face */}
      <mesh position={[0, 0, 0.115]}>
        <planeGeometry args={[boardW, boardH]} />
        <meshBasicMaterial map={boardTex} />
      </mesh>
      <mesh position={[0, 0, -0.115]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[boardW, boardH]} />
        <meshBasicMaterial map={boardTex} />
      </mesh>

      {/* Circular Analog Station Clock mounted beside the board */}
      <group position={[boardW * 0.5 + 0.85, 0.1, 0]}>
        <mesh rotation={[Math.PI * 0.5, 0, 0]}>
          <cylinderGeometry args={[0.58, 0.58, 0.16, 24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.085]}>
          <circleGeometry args={[0.53, 24]} />
          <meshBasicMaterial map={clockTex} />
        </mesh>
        <mesh position={[0, 0, -0.085]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[0.53, 24]} />
          <meshBasicMaterial map={clockTex} />
        </mesh>
        {/* Connecting bracket */}
        <mesh position={[-0.45, 0, 0]}>
          <boxGeometry args={[0.55, 0.08, 0.08]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
