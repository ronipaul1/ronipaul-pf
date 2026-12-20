import {
  ArrowLeft,
  BookOpen,
  Camera,
  Gauge,
  Layers,
  MapPin,
  Moon,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sun,
} from "lucide-react";
import { useTheme } from "../../../theme/theme-context";
import { PORTFOLIO_STATIONS } from "../route/stationDefinitions";
import { MAX_COACH_COUNT, MIN_COACH_COUNT } from "../train/trainConstants";
import type { SimulationTelemetry } from "./TrainController";
import { CAMERA_MODE_OPTIONS, type CameraMode } from "../camera/cameraConfig";

interface SimulationControlsProps {
  telemetry: SimulationTelemetry;
  cameraMode: CameraMode;
  onChangeCameraMode: (mode: CameraMode) => void;
  onResetCamera: () => void;
  simplifiedCamera: boolean;
  onToggleSimplifiedCamera: () => void;
  coachCount: number;
  onChangeCoachCount: (count: number) => void;
  onDepart: () => void;
  onPause: () => void;
  onResume: () => void;
  onNextStation: () => void;
  onRestart: () => void;
  onSelectStationIndex: (index: number) => void;
  onChangeSpeedMultiplier: (mult: number) => void;
  hideBottomControls?: boolean;
  canReopenStationCard?: boolean;
  onReopenStationCard?: () => void;
}

const SPEED_OPTIONS = [0.5, 1, 1.5, 2];

/**
 * Minimal Phase 3 development HUD for testing journey states, acceleration,
 * braking accuracy, pause/resume, speed scaling, and camera follow modes.
 */
export function SimulationControls({
  telemetry,
  cameraMode,
  onChangeCameraMode,
  onResetCamera,
  simplifiedCamera,
  onToggleSimplifiedCamera,
  coachCount,
  onChangeCoachCount,
  onDepart,
  onPause,
  onResume,
  onNextStation,
  onRestart,
  onSelectStationIndex,
  onChangeSpeedMultiplier,
  hideBottomControls = false,
  canReopenStationCard = false,
  onReopenStationCard,
}: SimulationControlsProps) {
  const { theme, toggleTheme } = useTheme();
  const {
    status,
    currentStationIndex,
    currentStation,
    destinationStation,
    currentSpeed,
    distanceTraveled,
    remainingDistance,
    speedMultiplier,
  } = telemetry;

  const isMoving =
    status === "Departing" ||
    status === "Traveling" ||
    status === "Approaching Station" ||
    status === "Arriving";

  const canDepart =
    status === "Ready to Depart" ||
    status === "Idle" ||
    status === "At Station" ||
    status === "Journey Completed";
  const canPause = isMoving;
  const canResume = status === "Paused";
  const canNextStation =
    status === "At Station" || status === "Ready to Depart" || status === "Journey Completed";

  const speedKmh = Math.round(currentSpeed * 3.6);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-6">
      {/* Top Bar: Navigation + Telemetry Readout */}
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        <div className="pointer-events-auto surface-glass rounded-2xl px-3 py-2 sm:px-4 sm:py-3 flex items-center gap-2.5 sm:gap-3.5 shadow-lg">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-accent transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Portfolio
          </a>
          <div className="h-4 w-px bg-border" />
          <a
            href="/train-preview"
            className="text-xs font-medium text-muted hover:text-accent transition-colors"
          >
            Train Model
          </a>
          <div className="h-4 w-px bg-border" />
          <div>
            <p className="kicker text-[10px]">
              RP Developer Express · {PORTFOLIO_STATIONS.length} Stations
            </p>
            <h1 className="font-display text-sm sm:text-base font-bold text-fg leading-tight">
              RP Developer Express
            </h1>
          </div>
        </div>

        {/* Live Telemetry Summary Card */}
        <div className="pointer-events-auto surface-glass rounded-2xl px-3 py-2 sm:px-4 sm:py-3 shadow-lg flex flex-wrap items-center gap-2.5 sm:gap-6">
          <div>
            <span className="mono text-[10px] uppercase tracking-wider text-muted block">Status</span>
            <span className="text-xs font-semibold text-accent">{status}</span>
          </div>
          <div>
            <span className="mono text-[10px] uppercase tracking-wider text-muted flex items-center gap-1">
              <MapPin className="w-3 h-3 text-accent" /> Current
            </span>
            <span className="text-xs font-medium text-fg">{currentStation.name}</span>
          </div>
          <div>
            <span className="mono text-[10px] uppercase tracking-wider text-muted block">
              Next Stop
            </span>
            <span className="text-xs font-medium text-fg">{destinationStation.name}</span>
          </div>
          <div>
            <span className="mono text-[10px] uppercase tracking-wider text-muted flex items-center gap-1">
              <Gauge className="w-3 h-3 text-accent-2" /> Speed
            </span>
            <span className="mono text-xs font-semibold text-fg">
              {currentSpeed.toFixed(1)} m/s ({speedKmh} km/h)
            </span>
          </div>
          <div>
            <span className="mono text-[10px] uppercase tracking-wider text-muted block">Traveled</span>
            <span className="mono text-xs font-semibold text-fg">{distanceTraveled.toFixed(1)} m</span>
          </div>
          <div>
            <span className="mono text-[10px] uppercase tracking-wider text-muted block">Remaining</span>
            <span className="mono text-xs font-semibold text-fg">{remainingDistance.toFixed(1)} m</span>
          </div>
        </div>
      </div>

      {/* Bottom Simulation Controls Bar */}
      {!hideBottomControls && (
        <div className="flex flex-col items-center gap-1.5 sm:gap-2">
        <div className="pointer-events-auto surface-glass rounded-2xl p-1.5 sm:p-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 shadow-lg">
          <button
            type="button"
            onClick={onDepart}
            disabled={!canDepart}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-fg text-bg hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed transition-opacity"
          >
            <Play className="w-3.5 h-3.5" />
            Depart
          </button>

          <button
            type="button"
            onClick={onNextStation}
            disabled={!canNextStation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-accent text-bg hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed transition-opacity"
          >
            <SkipForward className="w-3.5 h-3.5" />
            Next Station
          </button>

          <button
            type="button"
            onClick={onPause}
            disabled={!canPause}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-border text-fg hover:border-accent disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            <Pause className="w-3.5 h-3.5" />
            Pause
          </button>

          <button
            type="button"
            onClick={onResume}
            disabled={!canResume}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-accent-2 text-accent-2 bg-accent-2/15 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            Resume
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-border text-muted hover:text-fg hover:border-accent transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart
          </button>

          <div className="h-5 w-px bg-border mx-0.5 hidden sm:block" />

          {/* Simulation Speed Multiplier */}
          <div className="flex items-center gap-1 px-1.5 py-1 rounded-xl border border-border">
            <span className="mono text-[10px] uppercase text-muted px-1">Sim</span>
            {SPEED_OPTIONS.map((mult) => (
              <button
                key={mult}
                type="button"
                onClick={() => onChangeSpeedMultiplier(mult)}
                className={`px-2 py-1 rounded-lg mono text-[11px] font-medium transition-colors ${
                  speedMultiplier === mult
                    ? "bg-fg text-bg"
                    : "text-muted hover:text-fg"
                }`}
              >
                {mult}x
              </button>
            ))}
          </div>

          {/* Temporary Phase 6 Camera Mode Selector & Reset */}
          <div className="flex flex-wrap items-center gap-1 px-1.5 py-1 rounded-xl border border-border">
            <span className="inline-flex items-center gap-1 mono text-[10px] uppercase text-accent px-1">
              <Camera className="w-3 h-3" />
              <span className="hidden sm:inline">Cam:</span>
              <span>
                {CAMERA_MODE_OPTIONS.find((opt) => opt.id === cameraMode)?.label ?? cameraMode}
              </span>
            </span>
            {CAMERA_MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                title={opt.description}
                aria-pressed={cameraMode === opt.id}
                onClick={() => onChangeCameraMode(opt.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  cameraMode === opt.id
                    ? "bg-accent text-bg"
                    : "text-muted hover:text-fg hover:bg-white/5"
                }`}
              >
                <span className="hidden md:inline">{opt.label}</span>
                <span className="md:hidden">{opt.shortLabel}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={onResetCamera}
              title="Reset camera framing"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border border-border text-fg hover:border-accent transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Camera</span>
            </button>
            <button
              type="button"
              aria-pressed={simplifiedCamera}
              onClick={onToggleSimplifiedCamera}
              title="Simplified low-motion camera fallback (also auto-enabled for prefers-reduced-motion)"
              className={`px-2 py-1 rounded-lg mono text-[10px] border transition-colors ${
                simplifiedCamera
                  ? "border-accent-2 text-accent-2 bg-accent-2/15"
                  : "border-transparent text-muted hover:text-fg"
              }`}
            >
              Calm
            </button>
          </div>

          {/* Configurable Coach Count (only adjustable while stopped at start to keep route clean) */}
          <div className="flex items-center gap-1 px-2 py-1 rounded-xl border border-border text-xs">
            <Layers className="w-3.5 h-3.5 text-accent" />
            <button
              type="button"
              onClick={() => onChangeCoachCount(Math.max(MIN_COACH_COUNT, coachCount - 1))}
              disabled={coachCount <= MIN_COACH_COUNT || isMoving}
              aria-label="Decrease coach count"
              className="w-5 h-5 rounded border border-border flex items-center justify-center text-fg hover:border-accent disabled:opacity-35"
            >
              -
            </button>
            <span className="mono font-semibold text-fg w-4 text-center">{coachCount}</span>
            <button
              type="button"
              onClick={() => onChangeCoachCount(Math.min(MAX_COACH_COUNT, coachCount + 1))}
              disabled={coachCount >= MAX_COACH_COUNT || isMoving}
              aria-label="Increase coach count"
              className="w-5 h-5 rounded border border-border flex items-center justify-center text-fg hover:border-accent disabled:opacity-35"
            >
              +
            </button>
          </div>

          {/* Centralized 9-Station Corridor Direct Selector */}
          <div className="flex items-center gap-1 px-1.5 py-1 rounded-xl border border-border">
            <span className="mono text-[10px] uppercase text-muted px-1">Stations</span>
            {PORTFOLIO_STATIONS.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                title={st.name}
                disabled={isMoving}
                onClick={() => onSelectStationIndex(idx)}
                className={`px-2 py-1 rounded-lg mono text-[11px] font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  currentStationIndex === idx
                    ? "bg-accent text-bg"
                    : "text-muted hover:text-fg"
                }`}
              >
                {st.platformNumber}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light studio" : "Switch to dark studio"}
            className="w-8 h-8 rounded-xl border border-border flex items-center justify-center text-muted hover:text-accent hover:border-accent transition-colors"
          >
            {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          {canReopenStationCard && onReopenStationCard && (
            <button
              type="button"
              onClick={onReopenStationCard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-teal-400/50 bg-teal-500/15 text-teal-300 hover:bg-teal-500/25 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Station Card
            </button>
          )}
        </div>
        </div>
      )}
    </div>
  );
}
