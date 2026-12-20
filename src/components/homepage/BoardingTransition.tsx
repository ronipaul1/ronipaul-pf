import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import type { SimulationTelemetry } from "../three/simulation/TrainController";

export type BoardingPhase = "ready" | "closing-doors" | "aboard";

interface BoardingTransitionProps {
  phase: BoardingPhase;
  telemetry: SimulationTelemetry;
  reducedMotion: boolean;
  hideControlBar?: boolean;
  canReopenStationCard?: boolean;
  onReopenStationCard?: () => void;
  onDepart: () => void;
  onPause: () => void;
  onResume: () => void;
  onNextStation: () => void;
  onResetToBoarding: () => void;
}

/**
 * Displays a concise boarding cue as doors close on Platform 01, plus minimal
 * development transit controls once aboard so departure, pause/resume, and
 * About Central arrival can be verified without building the full Phase 8 HUD yet.
 */
export function BoardingTransition({
  phase,
  telemetry,
  reducedMotion,
  hideControlBar = false,
  canReopenStationCard = false,
  onReopenStationCard,
  onDepart,
  onPause,
  onResume,
  onNextStation,
  onResetToBoarding,
}: BoardingTransitionProps) {
  const { status, currentStation, destinationStation, currentSpeed, remainingDistance } =
    telemetry;
  const speedKmh = Math.round(currentSpeed * 3.6);
  const isMoving =
    status === "Departing" ||
    status === "Traveling" ||
    status === "Approaching Station" ||
    status === "Arriving";
  const canDepart =
    status === "At Station" ||
    status === "Ready to Depart" ||
    status === "Idle" ||
    status === "Journey Completed";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center gap-2 px-3 pb-[env(safe-area-inset-bottom)] sm:bottom-5">
      <AnimatePresence>
        {phase === "closing-doors" && (
          <motion.div
            key="door-cue"
            role="status"
            aria-live="polite"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: reducedMotion ? 0.05 : 0.25 }}
            className="rounded-full border border-amber-400/40 bg-[#06152c]/90 px-4 py-2 text-xs font-medium text-white shadow-xl backdrop-blur-md"
          >
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
            All aboard · Securing coach doors for departure to About Central
          </motion.div>
        )}
      </AnimatePresence>

      {phase === "aboard" && !hideControlBar && (
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0.05 : 0.35 }}
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#06152c]/85 px-3.5 py-2.5 text-slate-100 shadow-xl backdrop-blur-md sm:gap-3"
        >
          {/* Minimal Journey Readout */}
          <div className="flex items-center gap-3 border-r border-white/15 pr-3 text-xs">
            <div>
              <span className="block mono text-[9px] uppercase tracking-wider text-teal-300">
                {status}
              </span>
              <span className="font-semibold text-white">
                {currentStation.name}
                {isMoving ? ` → ${destinationStation.name}` : ""}
              </span>
            </div>
            <div className="hidden sm:block">
              <span className="block mono text-[9px] uppercase tracking-wider text-slate-400">
                Speed · Rem
              </span>
              <span className="mono text-[11px] font-medium text-slate-200">
                {speedKmh} km/h · {Math.round(remainingDistance)} m
              </span>
            </div>
          </div>

          {/* Minimal Working Controls (retained for Phase 7 verification) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {canDepart && (
              <button
                type="button"
                onClick={onDepart}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#06152c] transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Depart
              </button>
            )}

            {isMoving && (
              <button
                type="button"
                onClick={onPause}
                className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </button>
            )}

            {status === "Paused" && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex items-center gap-1 rounded-xl border border-teal-400/50 bg-teal-500/20 px-3 py-1.5 text-xs font-semibold text-teal-200 transition-colors hover:bg-teal-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Resume
              </button>
            )}

            {status === "At Station" && (
              <button
                type="button"
                onClick={onNextStation}
                className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                Next Station
              </button>
            )}

            {canReopenStationCard && onReopenStationCard && (
              <button
                type="button"
                onClick={onReopenStationCard}
                className="inline-flex items-center gap-1 rounded-xl border border-teal-400/45 bg-teal-400/15 px-3 py-1.5 text-xs font-semibold text-teal-200 transition-colors hover:bg-teal-400/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Station Card</span>
              </button>
            )}

            <button
              type="button"
              onClick={onResetToBoarding}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-white/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return</span>
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
