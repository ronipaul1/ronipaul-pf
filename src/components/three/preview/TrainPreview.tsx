import { Component, Suspense, useEffect, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { useTheme } from "../../../theme/theme-context";
import { DEFAULT_COACH_COUNT } from "../train/trainConstants";
import { BulletTrain } from "../train/BulletTrain";
import { PreviewTrack } from "./PreviewTrack";
import { PreviewCamera, type CameraPresetKey } from "./PreviewCamera";
import { PreviewControls } from "./PreviewControls";

function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function StudioFallback({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col items-center justify-center p-6 text-center gap-4">
      <p className="kicker">RP Developer Express · 3D Preview</p>
      <h1 className="section-heading text-2xl">{message}</h1>
      <a
        href="/"
        className="px-5 py-2.5 rounded-full bg-fg text-bg text-sm font-semibold hover:opacity-90 transition-opacity"
      >
        Return to Portfolio
      </a>
    </div>
  );
}

/**
 * Isolated Phase 2 development preview route for inspecting the RP Developer Express
 * Indian Bullet Train model in a neutral studio environment.
 */
export function TrainPreview() {
  const { theme } = useTheme();
  const [preset, setPreset] = useState<CameraPresetKey>("threeQuarter");
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [coachCount, setCoachCount] = useState(DEFAULT_COACH_COUNT);
  const [lightsEnabled, setLightsEnabled] = useState(true);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [webglSupported] = useState(isWebGLAvailable);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "RP Developer Express — 3D Train Preview";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  if (!webglSupported) {
    return <StudioFallback message="WebGL is unavailable in this browser environment." />;
  }

  const isDark = theme === "dark";
  const bgHex = isDark ? "#12161f" : "#dfe5ee";
  const groundHex = isDark ? "#191e29" : "#cfd7e3";

  const handleSelectPreset = (nextPreset: CameraPresetKey) => {
    setPreset(nextPreset);
    setPresetTrigger((n) => n + 1);
  };

  const handleReset = () => {
    setPreset("threeQuarter");
    setPresetTrigger((n) => n + 1);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none" style={{ backgroundColor: bgHex }}>
      <PreviewControls
        preset={preset}
        onSelectPreset={handleSelectPreset}
        onResetCamera={handleReset}
        coachCount={coachCount}
        onChangeCoachCount={setCoachCount}
        lightsEnabled={lightsEnabled}
        onToggleLights={() => setLightsEnabled((v) => !v)}
        doorsOpen={doorsOpen}
        onToggleDoors={() => setDoorsOpen((v) => !v)}
      />

      <CanvasErrorBoundary fallback={<StudioFallback message="3D preview encountered a rendering error." />}>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            powerPreference: "high-performance",
          }}
          camera={{ fov: 38, near: 0.25, far: 350, position: [13.5, 4.1, 63] }}
        >
          <color attach="background" args={[bgHex]} />
          <fog attach="fog" args={[bgHex, 95, 240]} />

          {/* Soft neutral studio lighting */}
          <ambientLight intensity={isDark ? 0.45 : 0.65} />
          <hemisphereLight
            args={[isDark ? "#b8c7de" : "#f7faff", isDark ? "#232834" : "#8b95a6", isDark ? 0.52 : 0.72]}
          />
          <directionalLight
            position={[26, 38, 30]}
            intensity={isDark ? 1.55 : 1.85}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-near={5}
            shadow-camera-far={180}
            shadow-camera-left={-90}
            shadow-camera-right={90}
            shadow-camera-top={45}
            shadow-camera-bottom={-45}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-24, 16, -22]} intensity={0.55} color="#c5d6f0" />

          {/* Procedural studio softbox environment (no external HDR network calls) */}
          <Environment resolution={256}>
            <group rotation={[-Math.PI / 3, 0, 0]}>
              <Lightformer
                form="rect"
                intensity={1.7}
                color="#ffffff"
                scale={[35, 8, 1]}
                position={[0, 14, -10]}
              />
              <Lightformer
                form="rect"
                intensity={0.75}
                color="#d8e6f8"
                scale={[35, 6, 1]}
                position={[18, 8, 12]}
                rotation={[0, -Math.PI / 2, 0]}
              />
              <Lightformer
                form="rect"
                intensity={0.75}
                color="#fff3de"
                scale={[35, 6, 1]}
                position={[-18, 8, 8]}
                rotation={[0, Math.PI / 2, 0]}
              />
            </group>
          </Environment>

          <Suspense fallback={null}>
            <BulletTrain
              coachCount={coachCount}
              lightsEnabled={lightsEnabled}
              doorOpenAmount={doorsOpen ? 1 : 0}
            />
            <PreviewTrack length={185} />
          </Suspense>

          {/* Neutral studio floor */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
            <planeGeometry args={[420, 420]} />
            <meshStandardMaterial color={groundHex} roughness={0.92} metalness={0.04} />
          </mesh>

          <PreviewCamera
            preset={preset}
            presetTrigger={presetTrigger}
            coachCount={coachCount}
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}

export default TrainPreview;
