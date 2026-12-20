import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence } from "framer-motion";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { DEFAULT_COACH_COUNT } from "../train/trainConstants";
import { getRailwayRoute } from "../route/railwayRoute";
import { PORTFOLIO_STATIONS } from "../route/stationDefinitions";
import { RailwayTrack } from "../railway/RailwayTrack";
import { IndianEnvironment } from "../environment/IndianEnvironment";
import { DAYTIME_ATMOSPHERE } from "../config/environmentConfig";
import { getAdaptiveRenderQuality } from "../config/performanceConfig";
import {
  TrainController,
  type JourneyStatus,
  type SimulationTelemetry,
  type TrainPoseRef,
  type TrainSimulationHandle,
} from "./TrainController";
import { getInitialCameraPosition, type CameraMode } from "../camera/cameraConfig";
import {
  CameraController,
  type CameraControllerHandle,
} from "../camera/CameraController";
import { useSceneHydration } from "./useSceneHydration";
import { SimulationControls } from "./SimulationControls";
import { StationArrivalCard } from "../../stations/StationArrivalCard";
import { useStationArrivalState } from "../../stations/useStationArrivalState";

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

class SimErrorBoundary extends Component<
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

function SimFallback({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col items-center justify-center p-6 text-center gap-4">
      <p className="kicker">RP Developer Express · Simulation Preview</p>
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

function RendererStatsMonitor() {
  const { gl } = useThree();
  const lastLogRef = useRef(0);

  useFrame((state) => {
    if (state.clock.elapsedTime - lastLogRef.current >= 1.0) {
      lastLogRef.current = state.clock.elapsedTime;
      (window as unknown as Record<string, unknown>).__SIM_RENDER_STATS__ = {
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
      };
    }
  });

  return null;
}

/**
 * Complete continuous 9-station railway simulation preview accessible at
 * /simulation-preview or ?preview=simulation (?station=0..8 for initial stop).
 */
interface SimulationPreviewProps {
  onOpenStandard?: (sectionHash?: string) => void;
}

export function SimulationPreview({ onOpenStandard }: SimulationPreviewProps = {}) {
  const route = useMemo(() => getRailwayRoute(), []);
  const trainRef = useRef<TrainSimulationHandle>(null);

  const initialStationIndex = useMemo(() => {
    if (typeof window === "undefined") return 0;
    const raw = new URLSearchParams(window.location.search).get("station");
    const parsed = raw !== null ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed)
      ? Math.max(0, Math.min(PORTFOLIO_STATIONS.length - 1, parsed))
      : 0;
  }, []);

  const initialDestIndex = (initialStationIndex + 1) % PORTFOLIO_STATIONS.length;
  const initialSample = useMemo(
    () => route.getSampleAtDistance(PORTFOLIO_STATIONS[initialStationIndex].stopDistance),
    [route, initialStationIndex]
  );

  const [coachCount, setCoachCount] = useState(DEFAULT_COACH_COUNT);
  const [cameraMode, setCameraMode] = useState<CameraMode>("auto");
  const [simplifiedCamera, setSimplifiedCamera] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [webglSupported] = useState(isWebGLAvailable);
  const quality = useMemo(() => getAdaptiveRenderQuality(), []);
  const { hydrationStage, forceCompleteHydration } = useSceneHydration(
    webglSupported,
    initialStationIndex !== 0
  );
  const cameraRef = useRef<CameraControllerHandle>(null);

  const initialStatus: JourneyStatus =
    initialStationIndex === 0 ? "Ready to Depart" : "At Station";
  const initialRemaining =
    PORTFOLIO_STATIONS[initialDestIndex].stopDistance >=
    PORTFOLIO_STATIONS[initialStationIndex].stopDistance
      ? PORTFOLIO_STATIONS[initialDestIndex].stopDistance -
        PORTFOLIO_STATIONS[initialStationIndex].stopDistance
      : route.totalLength -
        PORTFOLIO_STATIONS[initialStationIndex].stopDistance +
        PORTFOLIO_STATIONS[initialDestIndex].stopDistance;

  const poseRef = useRef<TrainPoseRef>({
    leadPosition: initialSample.position.clone(),
    leadForward: initialSample.tangent.clone(),
    speed: 0,
    routeDistance: PORTFOLIO_STATIONS[initialStationIndex].stopDistance,
    status: initialStatus,
    currentStationIndex: initialStationIndex,
    destinationStationIndex: initialDestIndex,
    remainingDistance: initialRemaining,
  });

  const initialCam = useMemo(() => {
    const aspect =
      typeof window !== "undefined" && window.innerHeight > 0
        ? window.innerWidth / window.innerHeight
        : 16 / 9;
    return getInitialCameraPosition(aspect);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setSimplifiedCamera(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const [telemetry, setTelemetry] = useState<SimulationTelemetry>({
    status: initialStatus,
    currentStationIndex: initialStationIndex,
    destinationStationIndex: initialDestIndex,
    currentSpeed: 0,
    targetSpeed: 0,
    distanceTraveled:
      PORTFOLIO_STATIONS[initialStationIndex].stopDistance - PORTFOLIO_STATIONS[0].stopDistance,
    routeDistance: PORTFOLIO_STATIONS[initialStationIndex].stopDistance,
    remainingDistance: initialRemaining,
    speedMultiplier: 1,
    currentStation: PORTFOLIO_STATIONS[initialStationIndex],
    destinationStation: PORTFOLIO_STATIONS[initialDestIndex],
  });

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "RP Developer Express — Railway Simulation Preview";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const handleTelemetry = useCallback((next: SimulationTelemetry) => {
    setTelemetry(next);
  }, []);

  const arrival = useStationArrivalState({
    telemetry,
    enabled: webglSupported,
    allowReadyAtOrigin: true,
  });

  const handleOpenStandard = useCallback(
    (hash?: string) => {
      if (onOpenStandard) {
        onOpenStandard(hash);
        return;
      }
      if (typeof window !== "undefined") {
        window.location.assign(`/standard${hash || ""}`);
      }
    },
    [onOpenStandard]
  );

  if (!webglSupported) {
    return <SimFallback message="WebGL is unavailable in this browser environment." />;
  }

  const activeStationId =
    telemetry.status === "Ready to Depart" ||
    telemetry.status === "At Station" ||
    telemetry.status === "Journey Completed"
      ? telemetry.currentStation.id
      : undefined;

  return (
    <div
      className="relative w-screen h-screen overflow-hidden select-none"
      style={{ backgroundColor: DAYTIME_ATMOSPHERE.fogColor }}
    >
      <SimulationControls
        telemetry={telemetry}
        cameraMode={cameraMode}
        onChangeCameraMode={setCameraMode}
        onResetCamera={() => cameraRef.current?.resetCamera()}
        simplifiedCamera={simplifiedCamera}
        onToggleSimplifiedCamera={() => setSimplifiedCamera((s) => !s)}
        coachCount={coachCount}
        onChangeCoachCount={setCoachCount}
        onDepart={() => trainRef.current?.depart()}
        onPause={() => trainRef.current?.pause()}
        onResume={() => trainRef.current?.resume()}
        onNextStation={() => trainRef.current?.nextStation()}
        onRestart={() => {
          trainRef.current?.restart();
          arrival.resetArrivalState();
        }}
        onSelectStationIndex={(idx) => {
          forceCompleteHydration();
          trainRef.current?.jumpToStation(idx);
        }}
        onChangeSpeedMultiplier={(mult) => trainRef.current?.setSpeedMultiplier(mult)}
        hideBottomControls={arrival.showCard}
        canReopenStationCard={arrival.canReopenCard}
        onReopenStationCard={arrival.reopenCard}
      />

      <AnimatePresence mode="wait">
        {arrival.showCard && (
          <StationArrivalCard
            key={`sim-arrival-${arrival.stationId}`}
            stationId={arrival.stationId}
            reducedMotion={simplifiedCamera}
            onClose={arrival.closeCard}
            onContinueJourney={() => arrival.continueJourney(() => trainRef.current?.depart())}
            onRestartJourney={() => {
              trainRef.current?.restart();
              arrival.resetArrivalState();
            }}
            onOpenStandard={handleOpenStandard}
          />
        )}
      </AnimatePresence>

      <SimErrorBoundary fallback={<SimFallback message="3D simulation encountered a rendering error." />}>
        <Canvas
          shadows
          dpr={quality.dpr}
          gl={{
            antialias: quality.antialias,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            powerPreference: "high-performance",
          }}
          camera={{
            fov: initialCam.fov,
            near: 0.3,
            far: 3000,
            position: initialCam.position,
          }}
        >
          <Suspense fallback={null}>
            <IndianEnvironment
              route={route}
              poseRef={poseRef}
              hydrationStage={hydrationStage}
            />
            <RailwayTrack
              route={route}
              coachCount={coachCount}
              activeStationId={activeStationId}
              poseRef={poseRef}
              hydrationStage={hydrationStage}
              eagerStationIndex={initialStationIndex}
            />
            <TrainController
              ref={trainRef}
              route={route}
              coachCount={coachCount}
              lightsEnabled
              initialStationIndex={initialStationIndex}
              poseRef={poseRef}
              onTelemetry={handleTelemetry}
            />
          </Suspense>

          <RendererStatsMonitor />
          <CameraController
            ref={cameraRef}
            mode={cameraMode}
            poseRef={poseRef}
            route={route}
            coachCount={coachCount}
            simplifiedMotion={simplifiedCamera}
          />
        </Canvas>
      </SimErrorBoundary>
    </div>
  );
}

export default SimulationPreview;
