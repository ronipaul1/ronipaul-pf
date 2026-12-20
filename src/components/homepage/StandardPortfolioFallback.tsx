import { AlertTriangle, FileText, RefreshCw } from "lucide-react";
import { profile } from "../../data/profile";

interface StandardPortfolioFallbackProps {
  reason?: string;
  onOpenStandard: () => void;
  onRetry?: () => void;
}

/**
 * Accessible fallback rendered if WebGL is unavailable or the 3D scene fails to initialize,
 * preserving immediate access to Roni Paul's existing Standard Portfolio.
 */
export function StandardPortfolioFallback({
  reason,
  onOpenStandard,
  onRetry,
}: StandardPortfolioFallbackProps) {
  return (
    <div
      role="region"
      aria-label="3D experience unavailable fallback"
      className="flex min-h-dvh w-full items-center justify-center bg-[#06152c] p-6 text-slate-100"
    >
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#092042]/90 p-7 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-400/15 text-amber-300">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="mono text-[11px] uppercase tracking-widest text-teal-300">
          RP Developer Express
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold text-white">
          {profile.name}
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          {profile.specialty} · {profile.location}
        </p>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          {reason ||
            "The real-time 3D railway view could not initialize in this browser context. You can view the full Standard Portfolio immediately without 3D graphics."}
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onOpenStandard}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-[#06152c] shadow-md transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            View Standard Portfolio
          </button>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry 3D View
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
