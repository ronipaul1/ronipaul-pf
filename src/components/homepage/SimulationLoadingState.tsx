import { useEffect, useRef, useState } from "react";
import { useProgress } from "@react-three/drei";
import { TrainLoaderView } from "./TrainLoaderView";

interface SimulationLoadingStateProps {
  visible: boolean;
  progressPercent?: number;
  reducedMotion?: boolean;
  onOpenStandard: () => void;
}

/**
 * Unified loading state coordinator driving a single synchronized progress
 * value across the percentage readout, teal rail track, and bullet train position.
 * Only begins fading once both the 3D scene and Boarding Pass are ready AND
 * visual progress has smoothly reached 100%.
 */
export function SimulationLoadingState({
  visible,
  progressPercent = 26,
  reducedMotion = false,
  onOpenStandard,
}: SimulationLoadingStateProps) {
  const { active, progress } = useProgress();
  const targetRef = useRef(progressPercent);
  const [displayProgress, setDisplayProgress] = useState(progressPercent);
  const [prevVisible, setPrevVisible] = useState(visible);
  const [rendered, setRendered] = useState(visible);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setRendered(true);
    }
  }

  const dreiPct = active && Number.isFinite(progress) && progress > 0 ? Math.round(progress) : 0;
  const rawTarget = visible ? Math.min(99, Math.max(progressPercent, dreiPct)) : 100;
  targetRef.current = Math.max(targetRef.current, rawTarget);

  useEffect(() => {
    if (reducedMotion) {
      const id = window.requestAnimationFrame(() => setDisplayProgress(targetRef.current));
      return () => window.cancelAnimationFrame(id);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      setDisplayProgress((prev) => {
        const target = targetRef.current;
        if (prev >= target) return prev;
        const diff = target - prev;
        // Glide smoothly toward genuine progress (never outpacing real milestones, fast catch-up to 100%)
        const speed = target >= 100 ? Math.max(115, diff * 12) : Math.max(22, diff * 6.5);
        const next = Math.min(target, prev + speed * dt);
        return next;
      });

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, rendered]);

  const visualComplete = !visible && displayProgress >= 99.5;

  useEffect(() => {
    if (!visualComplete) return;
    const unmountDelay = reducedMotion ? 60 : 260;
    const timer = window.setTimeout(() => setRendered(false), unmountDelay);
    return () => window.clearTimeout(timer);
  }, [visualComplete, reducedMotion]);

  if (!rendered) return null;

  return (
    <TrainLoaderView
      progressPercent={displayProgress}
      fadingOut={visualComplete}
      reducedMotion={reducedMotion}
      onOpenStandard={onOpenStandard}
    />
  );
}
