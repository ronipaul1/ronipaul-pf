import { FileText } from "lucide-react";

interface TrainLoaderViewProps {
  progressPercent: number;
  fadingOut?: boolean;
  reducedMotion?: boolean;
  onOpenStandard: () => void;
}

/**
 * Lightweight dark-navy loading screen featuring an enlarged side-view
 * RP Developer Express inline SVG bullet train gliding left-to-right across
 * continuously scrolling railway sleepers. Text percentage, track fill,
 * and train horizontal position are driven by a single synchronized float value.
 */
export function TrainLoaderView({
  progressPercent,
  fadingOut = false,
  reducedMotion = false,
  onOpenStandard,
}: TrainLoaderViewProps) {
  const exactPct = Math.max(0, Math.min(100, progressPercent));
  const roundedPct = Math.round(exactPct);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Preparing your journey, ${roundedPct}% loaded`}
      className={`fixed inset-0 z-25 flex flex-col items-center justify-center bg-[#06152c] px-5 transition-opacity ${
        reducedMotion ? "duration-75" : "duration-250 ease-out"
      } ${fadingOut ? "pointer-events-none opacity-0" : "pointer-events-auto opacity-100"}`}
    >
      <div className="flex w-full max-w-[640px] flex-col items-center">
        {/* Track + ~60% Larger Aerodynamic Bullet Train (1:1 unified progress sync) */}
        <div className="relative w-full pt-16 sm:pt-20">
          <div
            className="absolute bottom-[7px] will-change-transform"
            style={{
              left: `${exactPct}%`,
              transform: `translate3d(-${exactPct}%, 0, 0)`,
            }}
          >
            <svg
              viewBox="0 0 340 60"
              aria-hidden="true"
              className="block h-auto w-[202px] select-none sm:w-[298px]"
            >
              <defs>
                <linearGradient id="rp-streak" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#94a3b8" stopOpacity="0" />
                  <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0.6" />
                </linearGradient>
                <linearGradient id="rp-hull" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="74%" stopColor="#f1f5f9" />
                  <stop offset="100%" stopColor="#cbd5e1" />
                </linearGradient>
                <linearGradient id="rp-canopy" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0f2d59" />
                  <stop offset="100%" stopColor="#041022" />
                </linearGradient>
                <linearGradient id="rp-headglow" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#fef3c7" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Subtle speed streaks behind trailing coach */}
              {!reducedMotion && (
                <g className="animate-loader-streak">
                  <rect x="0" y="20.5" width="23" height="1.8" rx="0.9" fill="url(#rp-streak)" />
                  <rect x="4" y="28.5" width="18" height="1.6" rx="0.8" fill="url(#rp-streak)" />
                  <rect x="1" y="36.5" width="21" height="1.8" rx="0.9" fill="url(#rp-streak)" />
                </g>
              )}

              {/* Subtle warm headlight beam ahead of nose */}
              <polygon points="319,40.2 339,37 339,46 319,42.5" fill="url(#rp-headglow)" />

              {/* Bogies & wheels resting flush on rail datum y=55.5 */}
              <g fill="#1e293b">
                <rect x="37" y="48.5" width="28" height="4.2" rx="1.6" />
                <rect x="122" y="48.5" width="28" height="4.2" rx="1.6" />
                <rect x="184" y="48.5" width="28" height="4.2" rx="1.6" />
                <rect x="266" y="48.5" width="28" height="4.2" rx="1.6" />
              </g>
              <g fill="#0f172a" stroke="#64748b" strokeWidth="1.2">
                <circle cx="44" cy="53" r="3" />
                <circle cx="58" cy="53" r="3" />
                <circle cx="129" cy="53" r="3" />
                <circle cx="143" cy="53" r="3" />
                <circle cx="191" cy="53" r="3" />
                <circle cx="205" cy="53" r="3" />
                <circle cx="273" cy="53" r="3" />
                <circle cx="287" cy="53" r="3" />
              </g>

              {/* Roof AC pods & sleek pantograph silhouette */}
              <rect x="64" y="13.5" width="34" height="3.2" rx="1.3" fill="#cbd5e1" />
              <rect x="196" y="13.5" width="30" height="3.2" rx="1.3" fill="#cbd5e1" />
              <path
                d="M126 16.5 L133 9.5 L142 9.5 M129 9.5 L144 9.5"
                stroke="#94a3b8"
                strokeWidth="1.4"
                strokeLinecap="round"
                fill="none"
              />

              {/* Flexible rubber inter-car gangway */}
              <rect x="160" y="17.5" width="10" height="31" rx="1" fill="#1e293b" />

              {/* Rear passenger coach */}
              <rect x="24" y="16" width="138" height="33" rx="4.5" fill="url(#rp-hull)" />
              <rect x="24" y="40.5" width="138" height="3.6" fill="#092654" />
              <rect x="24" y="44.1" width="138" height="2.1" fill="#14b8a6" />

              {/* Rear coach doors & recessed window band */}
              <rect x="31" y="21.5" width="12.5" height="25.5" rx="1.2" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.7" />
              <rect x="34" y="23.5" width="6.5" height="9.5" rx="1" fill="#0b1e38" />
              <rect x="142" y="21.5" width="12.5" height="25.5" rx="1.2" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.7" />
              <rect x="145" y="23.5" width="6.5" height="9.5" rx="1" fill="#0b1e38" />
              <g fill="#0b1e38">
                <rect x="49" y="23" width="14.5" height="9.5" rx="1.4" />
                <rect x="66.5" y="23" width="14.5" height="9.5" rx="1.4" />
                <rect x="84" y="23" width="14.5" height="9.5" rx="1.4" />
                <rect x="101.5" y="23" width="14.5" height="9.5" rx="1.4" />
                <rect x="119" y="23" width="14.5" height="9.5" rx="1.4" />
              </g>

              {/* Lead Shinkansen-inspired aerodynamic driving coach facing right */}
              <path
                d="M169 16 L236 16 C272 16, 305 25, 331 45 C334 47.4, 332 49.5, 325 49.5 L169 49.5 Z"
                fill="url(#rp-hull)"
              />

              {/* Continuous navy & teal stripe sweeping cleanly to nose chin */}
              <path d="M169 40.5 L278 40.5 C296 40.5, 312 42.8, 323 45.6 L169 45.6 Z" fill="#092654" />
              <path d="M169 44.1 L284 44.1 C301 44.1, 315 45.5, 326 47.2 L169 47.2 Z" fill="#14b8a6" />

              {/* Restrained Indian tricolor nose shoulder accent */}
              <path
                d="M236 20 C258 21.2, 281 29, 304 39.2 L297 39.2 C275 30, 255 23.4, 236 22.3 Z"
                fill="#ff9933"
              />
              <path
                d="M236 22.3 C255 23.4, 275 30, 297 39.2 L290 39.2 C269 30.8, 252 25.2, 236 24.3 Z"
                fill="#ffffff"
              />
              <path
                d="M236 24.3 C252 25.2, 269 30.8, 290 39.2 L282 39.2 C263 31.8, 249 27, 236 26.2 Z"
                fill="#138808"
              />

              {/* Sculpted deep-navy wrap-around windshield visor */}
              <path
                d="M236 16 C264 16.5, 291 23, 310 33.5 C300 35.4, 278 35.6, 262 31 C249 27.2, 241 21.5, 236 16 Z"
                fill="url(#rp-canopy)"
              />
              <path
                d="M248 18.5 C267 19.2, 285 23.4, 297 29.5"
                stroke="#7dd3fc"
                strokeOpacity="0.42"
                strokeWidth="1.3"
                strokeLinecap="round"
                fill="none"
              />

              {/* Lead coach passenger windows, flush door & LED headlight */}
              <rect x="176" y="21.5" width="12.5" height="25.5" rx="1.2" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.7" />
              <rect x="179" y="23.5" width="6.5" height="9.5" rx="1" fill="#0b1e38" />
              <g fill="#0b1e38">
                <rect x="194" y="23" width="13.5" height="9.5" rx="1.4" />
                <rect x="211" y="23" width="13.5" height="9.5" rx="1.4" />
                <rect x="228" y="23" width="11.5" height="9.5" rx="1.4" />
              </g>
              <ellipse cx="315" cy="41.2" rx="3.8" ry="1.8" fill="#fef3c7" />
            </svg>
          </div>

          {/* Minimal steel rail track + 1:1 synchronized teal progress fill (zero CSS transition skew) */}
          <div className="relative h-[4px] w-full overflow-hidden rounded-full bg-slate-500/40">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0d9488] to-[#2dd4bf] shadow-[0_0_12px_rgba(45,212,191,0.5)]"
              style={{ width: `${exactPct}%` }}
            />
          </div>

          {/* Continuously scrolling railway sleepers conveying smooth high-speed forward travel */}
          <div className="mt-[2px] h-[3.5px] w-full overflow-hidden opacity-80">
            <div
              className={`h-full w-[calc(100%+36px)] will-change-transform ${
                reducedMotion
                  ? "bg-[repeating-linear-gradient(90deg,rgba(148,163,184,0.34)_0px,rgba(148,163,184,0.34)_5px,transparent_5px,transparent_18px)]"
                  : "animate-loader-sleepers"
              }`}
            />
          </div>
        </div>

        {/* Status text + genuine percentage */}
        <p className="mt-5 flex items-baseline justify-center gap-2.5 text-base font-medium tracking-tight text-white sm:text-lg">
          <span>Preparing your journey…</span>
          <span className="mono text-base font-semibold text-[#2dd4bf] sm:text-lg">
            {roundedPct}%
          </span>
        </p>

        {/* Immediate Standard Portfolio fallback */}
        <button
          type="button"
          onClick={onOpenStandard}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-teal-400/35 bg-white/[0.03] px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-teal-300/70 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 sm:text-sm"
        >
          <FileText className="h-3.5 w-3.5 shrink-0 text-[#2dd4bf]" strokeWidth={1.75} aria-hidden="true" />
          <span>View Standard Portfolio</span>
        </button>
      </div>
    </div>
  );
}
