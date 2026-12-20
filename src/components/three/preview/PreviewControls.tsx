import { ArrowLeft, Camera, DoorOpen, Lightbulb, RotateCcw, Sun, Moon, Layers } from "lucide-react";
import { MAX_COACH_COUNT, MIN_COACH_COUNT } from "../train/trainConstants";
import type { CameraPresetKey } from "./PreviewCamera";
import { useTheme } from "../../../theme/theme-context";

interface PreviewControlsProps {
  preset: CameraPresetKey;
  onSelectPreset: (preset: CameraPresetKey) => void;
  onResetCamera: () => void;
  coachCount: number;
  onChangeCoachCount: (count: number) => void;
  lightsEnabled: boolean;
  onToggleLights: () => void;
  doorsOpen: boolean;
  onToggleDoors: () => void;
}

const PRESETS: Array<{ id: CameraPresetKey; label: string }> = [
  { id: "threeQuarter", label: "3/4 View" },
  { id: "nose", label: "Nose Close-up" },
  { id: "front", label: "Front" },
  { id: "side", label: "Side" },
  { id: "rear", label: "Rear" },
  { id: "top", label: "Top" },
];

export function PreviewControls({
  preset,
  onSelectPreset,
  onResetCamera,
  coachCount,
  onChangeCoachCount,
  lightsEnabled,
  onToggleLights,
  doorsOpen,
  onToggleDoors,
}: PreviewControlsProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto surface-glass rounded-2xl px-4 py-3 flex items-center gap-4 shadow-lg">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-accent transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Portfolio
          </a>
          <div className="h-4 w-px bg-border" />
          <div>
            <p className="kicker text-[10px]">Phase 2 · 3D Model Preview</p>
            <h1 className="font-display text-sm sm:text-base font-bold text-fg leading-tight">
              RP Developer Express
            </h1>
          </div>
        </div>

        {/* Right inspection toggles */}
        <div className="pointer-events-auto surface-glass rounded-2xl p-2 flex flex-wrap items-center gap-2 shadow-lg">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-border text-xs">
            <Layers className="w-3.5 h-3.5 text-accent" />
            <span className="text-muted hidden sm:inline">Units:</span>
            <button
              type="button"
              onClick={() => onChangeCoachCount(Math.max(MIN_COACH_COUNT, coachCount - 1))}
              disabled={coachCount <= MIN_COACH_COUNT}
              aria-label="Decrease coach count"
              className="w-5 h-5 rounded-md border border-border flex items-center justify-center text-fg hover:border-accent disabled:opacity-40"
            >
              -
            </button>
            <span className="mono font-semibold text-fg w-4 text-center">{coachCount}</span>
            <button
              type="button"
              onClick={() => onChangeCoachCount(Math.min(MAX_COACH_COUNT, coachCount + 1))}
              disabled={coachCount >= MAX_COACH_COUNT}
              aria-label="Increase coach count"
              className="w-5 h-5 rounded-md border border-border flex items-center justify-center text-fg hover:border-accent disabled:opacity-40"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleLights}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
              lightsEnabled
                ? "border-accent text-accent bg-accent-soft"
                : "border-border text-muted hover:text-fg"
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            Lights
          </button>

          <button
            type="button"
            onClick={onToggleDoors}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
              doorsOpen
                ? "border-accent-2 text-accent-2 bg-accent-2/15"
                : "border-border text-muted hover:text-fg"
            }`}
          >
            <DoorOpen className="w-3.5 h-3.5" />
            {doorsOpen ? "Doors Open" : "Doors Closed"}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch studio to light mode" : "Switch studio to dark mode"}
            className="w-8 h-8 rounded-xl border border-border flex items-center justify-center text-muted hover:text-accent hover:border-accent transition-colors"
          >
            {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Bottom camera preset bar */}
      <div className="flex flex-col items-center gap-2">
        <div className="pointer-events-auto surface-glass rounded-2xl p-1.5 flex flex-wrap items-center justify-center gap-1.5 shadow-lg">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 text-[11px] mono uppercase tracking-wider text-muted">
            <Camera className="w-3.5 h-3.5 text-accent" />
            Camera
          </span>
          {PRESETS.map((item) => {
            const active = preset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPreset(item.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                  active
                    ? "bg-fg text-bg"
                    : "text-muted hover:text-fg hover:bg-fg/5"
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onResetCamera}
            aria-label="Reset camera"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-muted hover:text-accent border border-transparent hover:border-border transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
        <p className="mono text-[10px] text-muted/80 bg-bg/60 backdrop-blur-sm px-3 py-1 rounded-full border border-border/50">
          Drag to orbit · Scroll / pinch to zoom · Right-drag to pan
        </p>
      </div>
    </div>
  );
}
