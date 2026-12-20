import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence } from "framer-motion";
import { getRailwayRoute } from "../three/route/railwayRoute";
import { PORTFOLIO_STATIONS } from "../three/route/stationDefinitions";
import type {
  SimulationTelemetry,
  TrainSimulationHandle,
} from "../three/simulation/TrainController";
import type { CameraControllerHandle } from "../three/camera/CameraController";
import type { CameraMode } from "../three/camera/cameraConfig";
import { BoardingExperience } from "./BoardingExperience";
import { BoardingTransition, type BoardingPhase } from "./BoardingTransition";
import { DeveloperBoardingPass } from "./DeveloperBoardingPass";
import { HomepageHeader } from "./HomepageHeader";
import { SimulationLoadingState } from "./SimulationLoadingState";
import { StandardPortfolioFallback } from "./StandardPortfolioFallback";
import { StationArrivalCard } from "../stations/StationArrivalCard";
import { useStationArrivalState } from "../stations/useStationArrivalState";

function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(window.WebGLRenderingContext || window.WebGL2RenderingContext);
}

class SceneErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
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

interface JourneyHomepageProps {
  onOpenStandard: (sectionHash?: string) => void;
}

function getInitialStationOverride(): number | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("station");
  if (raw === null) return null;
  const parsed = parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.min(PORTFOLIO_STATIONS.length - 1, parsed));
}

function buildStationTelemetry(stationIdx: number): SimulationTelemetry {
  const route = getRailwayRoute();
  const idx = Math.max(0, Math.min(PORTFOLIO_STATIONS.length - 1, stationIdx));
  const destIdx = (idx + 1) % PORTFOLIO_STATIONS.length;
  const curr = PORTFOLIO_STATIONS[idx];
  const dest = PORTFOLIO_STATIONS[destIdx];
  const remainingDistance =
    dest.stopDistance >= curr.stopDistance
      ? dest.stopDistance - curr.stopDistance
      : route.totalLength - curr.stopDistance + dest.stopDistance;
  return {
    status: idx === 0 ? "Ready to Depart" : "At Station",
    currentStationIndex: idx,
    destinationStationIndex: destIdx,
    currentSpeed: 0,
    targetSpeed: 0,
    distanceTraveled: curr.stopDistance - PORTFOLIO_STATIONS[0].stopDistance,
    routeDistance: curr.stopDistance,
    remainingDistance,
    speedMultiplier: 1,
    currentStation: curr,
    destinationStation: dest,
  };
}

/**
 * Phase 7 RP Developer Express homepage combining the full-screen Home Junction
 * 3D scene, Developer Boarding Pass, and animated boarding flow into the railway journey.
 */
export function JourneyHomepage({ onOpenStandard }: JourneyHomepageProps) {
  const trainRef = useRef<TrainSimulationHandle | null>(null);
  const cameraRef = useRef<CameraControllerHandle | null>(null);
  const boardingTimerRef = useRef<number | null>(null);
  const doorAnimRef = useRef<number | null>(null);

  const [initialStationOverride] = useState<number | null>(getInitialStationOverride);
  const initIdx = initialStationOverride ?? 0;

  const [webglSupported, setWebglSupported] = useState(isWebGLAvailable);
  const [sceneReady, setSceneReady] = useState(false);
  const [boardingPassReady, setBoardingPassReady] = useState(() => initialStationOverride !== null);
  const [loadProgress, setLoadProgress] = useState(26);
  const [stage, setStage] = useState<BoardingPhase>(
    initialStationOverride !== null ? "aboard" : "ready"
  );
  const [cameraMode, setCameraMode] = useState<CameraMode>(
    initialStationOverride !== null ? "auto" : "front"
  );
  const [doorOpenAmount, setDoorOpenAmount] = useState(
    initialStationOverride !== null ? 0 : 1
  );
  const [telemetry, setTelemetry] = useState<SimulationTelemetry>(() =>
    buildStationTelemetry(initIdx)
  );
  const [retryKey, setRetryKey] = useState(0);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "RP Developer Express — Roni Paul";
    return () => {
      document.title = prevTitle;
      if (boardingTimerRef.current !== null) window.clearTimeout(boardingTimerRef.current);
      if (doorAnimRef.current !== null) window.cancelAnimationFrame(doorAnimRef.current);
    };
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleBoardingPassReady = useCallback(() => {
    setBoardingPassReady(true);
  }, []);

  const handleLoadProgress = useCallback((percent: number) => {
    setLoadProgress((prev) => Math.max(prev, Math.min(98, percent)));
  }, []);

  const allReady = sceneReady && (stage !== "ready" || boardingPassReady);
  const effectiveTargetProgress = allReady ? 100 : loadProgress;

  const handleTelemetry = useCallback((next: SimulationTelemetry) => {
    setTelemetry(next);
  }, []);

  const arrival = useStationArrivalState({
    telemetry,
    enabled: sceneReady && stage === "aboard",
    allowReadyAtOrigin: initialStationOverride !== null,
  });

  const handleCloseStationCard = arrival.closeCard;

  const handleContinueFromStation = useCallback(() => {
    arrival.continueJourney(() => {
      trainRef.current?.depart();
    });
  }, [arrival]);

  const handleBoardTrain = useCallback(() => {
    // Prevent duplicate triggers while closing doors or already aboard
    if (stage !== "ready") return;
    setStage("closing-doors");

    // Shift camera smoothly toward the train and prepare Cinematic Auto transition
    const closeDurationMs = reducedMotion ? 80 : 650;
    const startTime = performance.now();

    const animateDoors = (now: number) => {
      const t = Math.min(1, (now - startTime) / closeDurationMs);
      const eased = 1 - Math.pow(1 - t, 2);
      setDoorOpenAmount(Math.max(0, 1 - eased));
      if (t < 1) {
        doorAnimRef.current = window.requestAnimationFrame(animateDoors);
      } else {
        doorAnimRef.current = null;
      }
    };

    if (reducedMotion) {
      setDoorOpenAmount(0);
    } else {
      doorAnimRef.current = window.requestAnimationFrame(animateDoors);
    }

    boardingTimerRef.current = window.setTimeout(() => {
      boardingTimerRef.current = null;
      setDoorOpenAmount(0);
      setCameraMode("auto");
      setStage("aboard");
      trainRef.current?.depart();
    }, closeDurationMs);
  }, [stage, reducedMotion]);

  const handleResetToBoarding = useCallback(() => {
    if (boardingTimerRef.current !== null) {
      window.clearTimeout(boardingTimerRef.current);
      boardingTimerRef.current = null;
    }
    if (doorAnimRef.current !== null) {
      window.cancelAnimationFrame(doorAnimRef.current);
      doorAnimRef.current = null;
    }
    trainRef.current?.restart();
    arrival.resetArrivalState();
    setDoorOpenAmount(1);
    setCameraMode("front");
    setStage("ready");
    cameraRef.current?.resetCamera();
  }, [arrival]);

  if (!webglSupported) {
    return <StandardPortfolioFallback onOpenStandard={() => onOpenStandard()} />;
  }

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#06152c]">
      <HomepageHeader
        currentStationName={telemetry.currentStation.name}
        currentPlatform={telemetry.currentStation.platformNumber}
        isBoarded={stage !== "ready"}
        onOpenStandard={() => onOpenStandard()}
        onResetToBoarding={handleResetToBoarding}
      />

      <SceneErrorBoundary
        fallback={
          <StandardPortfolioFallback
            reason="The 3D scene encountered a rendering error in this browser."
            onOpenStandard={() => onOpenStandard()}
            onRetry={() => {
              setSceneReady(false);
              setRetryKey((k) => k + 1);
            }}
          />
        }
      >
        <BoardingExperience
          key={retryKey}
          stage={stage}
          cameraMode={cameraMode}
          doorOpenAmount={doorOpenAmount}
          initialStationIndex={initIdx}
          activeStationId={telemetry.currentStation.id}
          reducedMotion={reducedMotion}
          trainRef={trainRef}
          cameraRef={cameraRef}
          onTelemetry={handleTelemetry}
          onSceneReady={handleSceneReady}
          onLoadProgress={handleLoadProgress}
          onWebGLError={() => setWebglSupported(false)}
        />
      </SceneErrorBoundary>

      <SimulationLoadingState
        visible={!allReady}
        progressPercent={effectiveTargetProgress}
        reducedMotion={reducedMotion}
        onOpenStandard={() => onOpenStandard()}
      />

      <AnimatePresence>
        {stage === "ready" && (
          <DeveloperBoardingPass
            key="boarding-pass"
            visible={stage === "ready"}
            interactive={allReady}
            isBoarding={false}
            reducedMotion={reducedMotion}
            onReady={handleBoardingPassReady}
            onBoardTrain={handleBoardTrain}
            onOpenStandard={() => onOpenStandard()}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {arrival.showCard && (
          <StationArrivalCard
            key={`arrival-${arrival.stationId}`}
            stationId={arrival.stationId}
            reducedMotion={reducedMotion}
            onClose={handleCloseStationCard}
            onContinueJourney={handleContinueFromStation}
            onRestartJourney={handleResetToBoarding}
            onOpenStandard={(hash) => onOpenStandard(hash)}
          />
        )}
      </AnimatePresence>

      <BoardingTransition
        phase={stage}
        telemetry={telemetry}
        reducedMotion={reducedMotion}
        hideControlBar={arrival.showCard}
        canReopenStationCard={arrival.canReopenCard}
        onReopenStationCard={arrival.reopenCard}
        onDepart={() => trainRef.current?.depart()}
        onPause={() => trainRef.current?.pause()}
        onResume={() => trainRef.current?.resume()}
        onNextStation={() => trainRef.current?.nextStation()}
        onResetToBoarding={handleResetToBoarding}
      />
    </div>
  );
}

export default JourneyHomepage;
