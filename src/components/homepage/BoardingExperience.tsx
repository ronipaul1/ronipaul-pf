import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { DEFAULT_COACH_COUNT } from "../three/train/trainConstants";
import { getRailwayRoute } from "../three/route/railwayRoute";
import { PORTFOLIO_STATIONS } from "../three/route/stationDefinitions";
import { RailwayTrack } from "../three/railway/RailwayTrack";
import { IndianEnvironment } from "../three/environment/IndianEnvironment";
import { DAYTIME_ATMOSPHERE } from "../three/config/environmentConfig";
import { getAdaptiveRenderQuality } from "../three/config/performanceConfig";
import {
  TrainController,
  type SimulationTelemetry,
  type TrainPoseRef,
  type TrainSimulationHandle,
} from "../three/simulation/TrainController";
import { useSceneHydration } from "../three/simulation/useSceneHydration";
import {
  CameraController,
  type CameraControllerHandle,
} from "../three/camera/CameraController";
import { getInitialCameraPosition, type CameraMode } from "../three/camera/cameraConfig";
import type { BoardingPhase } from "./BoardingTransition";

interface BoardingExperienceProps {
  stage: BoardingPhase;
  cameraMode: CameraMode;
  doorOpenAmount: number;
  initialStationIndex?: number;
  activeStationId: string;
  reducedMotion: boolean;
  trainRef: React.RefObject<TrainSimulationHandle | null>;
  cameraRef: React.RefObject<CameraControllerHandle | null>;
  onTelemetry: (telemetry: SimulationTelemetry) => void;
  onSceneReady: () => void;
  onLoadProgress?: (percent: number, label: string) => void;
  onWebGLError?: () => void;
}

function MountMilestone({
  percent,
  label,
  onReport,
}: {
  percent: number;
  label: string;
  onReport?: (percent: number, label: string) => void;
}) {
  useEffect(() => {
    onReport?.(percent, label);
  }, [percent, label, onReport]);
  return null;
}

function FirstFrameDetector({
  onSceneReady,
  onLoadProgress,
}: {
  onSceneReady: () => void;
  onLoadProgress?: (percent: number, label: string) => void;
}) {
  const frameCountRef = useRef(0);
  const reportedRef = useRef(false);
  const { gl, scene } = useThree();

  useFrame(() => {
    if (reportedRef.current) return;
    frameCountRef.current += 1;
    // Wait for 2 completed render passes so initial shader compilation & shadow map draw settle before reveal
    if (frameCountRef.current >= 2 && gl && scene) {
      reportedRef.current = true;
      onLoadProgress?.(98, "Home Junction ready");
      onSceneReady();
    }
  });

  return null;
}

/**
 * Full-screen interactive Home Junction 3D canvas driving the Phase 7 opening scene,
 * door-closing animation, and handoff to Cinematic Auto railway travel.
 */
export function BoardingExperience({
  stage,
  cameraMode,
  doorOpenAmount,
  initialStationIndex = 0,
  activeStationId,
  reducedMotion,
  trainRef,
  cameraRef,
  onTelemetry,
  onSceneReady,
  onLoadProgress,
  onWebGLError,
}: BoardingExperienceProps) {
  const route = getRailwayRoute();
  const quality = useMemo(() => getAdaptiveRenderQuality(), []);
  const [mountStep, setMountStep] = useState(0);
  const [firstFrameRendered, setFirstFrameRendered] = useState(false);
  const { hydrationStage, forceCompleteHydration } = useSceneHydration(
    firstFrameRendered,
    initialStationIndex !== 0
  );

  useEffect(() => {
    onLoadProgress?.(38, "Creating WebGL railway context...");
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      setMountStep(1);
      onLoadProgress?.(56, "Building Home Junction & tracks...");
      raf2 = window.requestAnimationFrame(() => {
        setMountStep(2);
        onLoadProgress?.(74, "Preparing bullet train & shaders...");
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [onLoadProgress]);

  useEffect(() => {
    if (stage !== "ready") {
      forceCompleteHydration();
    }
  }, [stage, forceCompleteHydration]);
  const clampedIdx = Math.max(0, Math.min(PORTFOLIO_STATIONS.length - 1, initialStationIndex));
  const initialStation = PORTFOLIO_STATIONS[clampedIdx];
  const initialDestIdx = (clampedIdx + 1) % PORTFOLIO_STATIONS.length;
  const initialDest = PORTFOLIO_STATIONS[initialDestIdx];
  const initialSample = route.getSampleAtDistance(initialStation.stopDistance);
  const initialRemaining =
    initialDest.stopDistance >= initialStation.stopDistance
      ? initialDest.stopDistance - initialStation.stopDistance
      : route.totalLength - initialStation.stopDistance + initialDest.stopDistance;

  const poseRef = useRef<TrainPoseRef>({
    leadPosition: initialSample.position.clone(),
    leadForward: initialSample.tangent.clone(),
    speed: 0,
    routeDistance: initialStation.stopDistance,
    status: clampedIdx === 0 ? "Ready to Depart" : "At Station",
    currentStationIndex: clampedIdx,
    destinationStationIndex: initialDestIdx,
    remainingDistance: initialRemaining,
  });

  const initialAspect =
    typeof window !== "undefined" && window.innerHeight > 0
      ? window.innerWidth / window.innerHeight
      : 16 / 9;
  const initialCam = getInitialCameraPosition(initialAspect);

  useEffect(() => {
    const onResize = () => {
      // CameraController adapts FOV smoothly to viewport changes via R3F size state
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 h-dvh w-screen overflow-hidden select-none"
      style={{ backgroundColor: DAYTIME_ATMOSPHERE.fogColor }}
    >
      <Canvas
        shadows
        dpr={quality.dpr}
        gl={{
          antialias: quality.antialias,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          powerPreference: "high-performance",
        }}
        onCreated={() => onLoadProgress?.(48, "Mounting terrain & tracks...")}
        onError={() => onWebGLError?.()}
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
          {mountStep >= 1 && (
            <RailwayTrack
              route={route}
              coachCount={DEFAULT_COACH_COUNT}
              activeStationId={activeStationId}
              poseRef={poseRef}
              hydrationStage={hydrationStage}
              eagerStationIndex={clampedIdx}
            />
          )}
          {mountStep >= 2 && (
            <>
              <TrainController
                ref={trainRef}
                route={route}
                coachCount={DEFAULT_COACH_COUNT}
                lightsEnabled
                doorOpenAmount={doorOpenAmount}
                initialStationIndex={clampedIdx}
                poseRef={poseRef}
                onTelemetry={onTelemetry}
              />
              <MountMilestone percent={88} label="Rendering first frame..." onReport={onLoadProgress} />
              <FirstFrameDetector
                onLoadProgress={onLoadProgress}
                onSceneReady={() => {
                  setFirstFrameRendered(true);
                  onSceneReady();
                }}
              />
            </>
          )}
        </Suspense>

        <CameraController
          ref={cameraRef}
          mode={cameraMode}
          poseRef={poseRef}
          route={route}
          coachCount={DEFAULT_COACH_COUNT}
          simplifiedMotion={reducedMotion}
          boardingShowcase={stage === "ready"}
        />
      </Canvas>
    </div>
  );
}
