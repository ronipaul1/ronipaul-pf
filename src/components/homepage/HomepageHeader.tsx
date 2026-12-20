import { FileText, Github, Linkedin, Mail } from "lucide-react";
import { profile } from "../../data/profile";

interface HomepageHeaderProps {
  currentStationName: string;
  currentPlatform: string;
  isBoarded: boolean;
  onOpenStandard: () => void;
  onResetToBoarding?: () => void;
}

/**
 * Compact Phase 7 homepage header exposing RP Developer Express branding,
 * instant Standard Portfolio access, and existing professional links.
 */
export function HomepageHeader({
  currentStationName,
  currentPlatform,
  isBoarded,
  onOpenStandard,
  onResetToBoarding,
}: HomepageHeaderProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="pointer-events-auto mx-auto flex h-13 max-w-7xl items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#06152c]/82 px-3.5 text-slate-100 shadow-lg backdrop-blur-md sm:h-14 sm:px-5">
        {/* Brand & Active Station */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-teal-400/40 bg-[#0b254a] font-display text-xs font-bold tracking-tight text-white shadow-inner"
            aria-hidden="true"
          >
            <span className="text-amber-400">R</span>
            <span>P</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-display text-sm font-bold tracking-tight text-white sm:text-base">
                RP Developer Express
              </span>
              <span className="hidden rounded-full border border-teal-400/35 bg-teal-500/15 px-2 py-0.5 mono text-[10px] uppercase tracking-wider text-teal-200 md:inline-block">
                PF {currentPlatform} · {currentStationName}
              </span>
            </div>
            <p className="truncate mono text-[10px] text-slate-300/80 md:hidden">
              PF {currentPlatform} · {currentStationName}
            </p>
          </div>
        </div>

        {/* Minimal Actions & Links */}
        <nav aria-label="Homepage utility navigation" className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isBoarded && onResetToBoarding && (
            <button
              type="button"
              onClick={onResetToBoarding}
              className="hidden rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:inline-flex"
            >
              Boarding Pass
            </button>
          )}

          <button
            type="button"
            onClick={onOpenStandard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:border-teal-300/60 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <FileText className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
            <span>Standard Portfolio</span>
          </button>

          <a
            href={profile.github}
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Roni Paul GitHub profile"
            className="hidden h-8 w-8 items-center justify-center rounded-xl border border-white/15 text-slate-200 transition-colors hover:border-teal-300/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:inline-flex"
          >
            <Github className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <a
            href={profile.linkedin}
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Roni Paul LinkedIn profile"
            className="hidden h-8 w-8 items-center justify-center rounded-xl border border-white/15 text-slate-200 transition-colors hover:border-teal-300/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:inline-flex"
          >
            <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <a
            href={`mailto:${profile.email}`}
            aria-label="Email Roni Paul"
            className="hidden h-8 w-8 items-center justify-center rounded-xl border border-white/15 text-slate-200 transition-colors hover:border-teal-300/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 md:inline-flex"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </nav>
      </div>
    </header>
  );
}
