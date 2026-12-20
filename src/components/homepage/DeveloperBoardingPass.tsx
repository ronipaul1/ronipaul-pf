import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  ExternalLink,
  FileText,
  Github,
  Linkedin,
  MapPin,
  TrainFront,
} from "lucide-react";
import { boardingMeta, profile, startup } from "../../data/profile";

interface DeveloperBoardingPassProps {
  visible: boolean;
  isBoarding: boolean;
  reducedMotion: boolean;
  interactive?: boolean;
  onReady?: () => void;
  onBoardTrain: () => void;
  onOpenStandard: () => void;
}

// Deterministic decorative barcode bars (explicitly non-scannable)
const TICKET_BAR_SEED = "RP-DEVELOPER-EXPRESS-HOME-JUNCTION-PF01";
const BARCODE_BARS = TICKET_BAR_SEED.split("").map((ch, i) => ({
  id: i,
  width: ((ch.charCodeAt(0) + i) % 3) + 1,
  tall: i % 5 !== 0,
}));

/**
 * Interactive developer boarding pass displayed beside the stationary Indian Bullet Train
 * at Home Junction (Platform 01). Desktop uses right-hand floating framing with subtle fine-pointer tilt;
 * mobile uses a clean lower-half readable card preserving train visibility above.
 */
export function DeveloperBoardingPass({
  visible,
  isBoarding,
  reducedMotion,
  interactive = true,
  onReady,
  onBoardTrain,
  onOpenStandard,
}: DeveloperBoardingPassProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const photoImgRef = useRef<HTMLImageElement>(null);
  const logoImgRef = useRef<HTMLImageElement>(null);
  const readyFiredRef = useRef(false);
  const [photoError, setPhotoError] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [allowPointerTilt, setAllowPointerTilt] = useState(false);

  const checkAssetsReady = useCallback(
    (forcePhoto = false, forceLogo = false) => {
      if (readyFiredRef.current) return;
      const pDone = forcePhoto || photoError || Boolean(photoImgRef.current?.complete);
      const lDone = forceLogo || logoError || Boolean(logoImgRef.current?.complete);
      if (pDone && lDone) {
        readyFiredRef.current = true;
        onReady?.();
      }
    },
    [photoError, logoError, onReady]
  );

  useEffect(() => {
    checkAssetsReady();
  }, [checkAssetsReady]);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, { stiffness: 160, damping: 22, mass: 0.45 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 160, damping: 22, mass: 0.45 });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const fineMq = window.matchMedia("(pointer: fine)");
    const mdMq = window.matchMedia("(min-width: 768px)");
    const updateTiltSupport = () => {
      setAllowPointerTilt(!reducedMotion && fineMq.matches && mdMq.matches);
    };
    updateTiltSupport();
    fineMq.addEventListener("change", updateTiltSupport);
    mdMq.addEventListener("change", updateTiltSupport);
    return () => {
      fineMq.removeEventListener("change", updateTiltSupport);
      mdMq.removeEventListener("change", updateTiltSupport);
    };
  }, [reducedMotion]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!allowPointerTilt || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      rotateYRaw.set(nx * 5.5);
      rotateXRaw.set(-ny * 5.5);
    },
    [allowPointerTilt, rotateXRaw, rotateYRaw]
  );

  const handleMouseLeave = useCallback(() => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  }, [rotateXRaw, rotateYRaw]);

  if (!visible) return null;

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.97 }}
      transition={{ duration: reducedMotion ? 0.08 : 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none fixed inset-x-3 bottom-2.5 z-20 flex justify-center pb-[env(safe-area-inset-bottom)] md:inset-x-auto md:bottom-auto md:right-6 md:top-[calc(50%+1.35rem)] md:-translate-y-1/2 lg:right-10"
      style={{ perspective: allowPointerTilt ? "1200px" : undefined }}
    >
      <motion.section
        ref={cardRef}
        aria-labelledby="boarding-pass-title"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={
          allowPointerTilt
            ? { rotateX, rotateY, transformStyle: "preserve-3d" }
            : undefined
        }
        className={`${
          interactive ? "pointer-events-auto" : "pointer-events-none"
        } relative max-h-[56dvh] w-full max-w-[440px] overflow-y-auto overflow-x-hidden overscroll-contain rounded-3xl border border-white/20 bg-[#06152c]/92 text-slate-100 shadow-[0_24px_60px_rgba(3,10,24,0.65)] backdrop-blur-md md:max-h-[calc(100dvh-5.5rem)] md:w-[404px] lg:w-[426px]`}
      >
        {/* Restrained Indian Tricolor Top Edge Ribbon */}
        <div className="flex h-1 w-full" aria-hidden="true">
          <span className="flex-1 bg-[#ff9933]" />
          <span className="flex-1 bg-white/95" />
          <span className="flex-1 bg-[#138808]" />
        </div>

        {/* Subtle metallic sheen overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.06] via-transparent to-teal-500/[0.06]"
        />

        {/* Upper Boarding Pass Main Section */}
        <div className="relative p-3.5 sm:p-4">
          {/* Ticket Header Row */}
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="inline-flex items-center gap-1.5 mono font-semibold uppercase tracking-widest text-amber-300">
              <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />
              {boardingMeta.trainName}
            </span>
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 mono uppercase tracking-wider text-slate-200">
              PF {boardingMeta.platform} · {boardingMeta.routeSummary}
            </span>
          </div>

          {/* Origin -> Destination Corridor Strip */}
          <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#092042]/80 px-3 py-1.5">
            <div>
              <span className="block mono text-[9px] uppercase tracking-wider text-slate-400">
                Origin
              </span>
              <span className="font-display text-xs font-bold text-white sm:text-sm">
                {boardingMeta.origin}
              </span>
            </div>

            <div className="flex flex-1 items-center gap-1 px-2" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              <span className="h-px flex-1 border-t border-dashed border-slate-400/50" />
              <ArrowRight className="h-3 w-3 text-amber-400" />
            </div>

            <div className="text-right">
              <span className="block mono text-[9px] uppercase tracking-wider text-slate-400">
                Destination
              </span>
              <span className="font-display text-xs font-bold text-white sm:text-sm">
                {boardingMeta.destination}
              </span>
            </div>
          </div>

          {/* Developer Identity with Preserved Real Portrait */}
          <div className="mt-2.5 flex items-start gap-3">
            <div className="relative h-16 w-15 shrink-0 overflow-hidden rounded-2xl border border-white/25 bg-[#0b254a] shadow-md sm:h-20 sm:w-18">
              {!photoError ? (
                <img
                  ref={photoImgRef}
                  src={profile.boardingPhoto}
                  alt="Roni Paul, Frontend Developer and Founder of GetMe"
                  onLoad={() => checkAssetsReady(true, false)}
                  onError={() => {
                    setPhotoError(true);
                    checkAssetsReady(true, false);
                  }}
                  className="h-full w-full object-cover object-top select-none"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-display text-xl font-bold text-teal-300">
                  {profile.initials}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1
                  id="boarding-pass-title"
                  className="font-display text-lg font-bold tracking-tight text-white sm:text-2xl"
                >
                  {profile.name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-teal-400/40 bg-teal-500/15 px-2 py-0.5 mono text-[9px] font-medium text-teal-200 sm:text-[10px]">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-400" aria-hidden="true" />
                  {profile.status}
                </span>
              </div>

              <p className="mt-0.5 text-xs font-semibold text-amber-300 sm:text-sm">
                {profile.specialty}
              </p>

              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="h-3 w-3 text-teal-300" aria-hidden="true" />
                  {profile.currentRole} @ {profile.currentCompany}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  {profile.location}
                </span>
              </div>
            </div>
          </div>

          {/* Concise Authentic Intro */}
          <p className="mt-2.5 text-[11px] leading-relaxed text-slate-200/90 sm:text-[12.5px]">
            {boardingMeta.shortIntro}
          </p>

          {/* Compact GetMe Identity Strip with Preserved Original Logo */}
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl border border-indigo-400/25 bg-[#0a234b]/85 px-2.5 py-1.5 sm:px-3 sm:py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="h-8 w-8 shrink-0 overflow-hidden rounded-[22%] border border-white/15 bg-[#071832] shadow-sm sm:h-9 sm:w-9">
                {!logoError ? (
                  <img
                    ref={logoImgRef}
                    src={startup.logo}
                    alt="GetMe startup logo"
                    onLoad={() => checkAssetsReady(false, true)}
                    onError={() => {
                      setLogoError(true);
                      checkAssetsReady(false, true);
                    }}
                    className="h-full w-full object-cover select-none"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-display text-xs font-bold text-indigo-300">
                    GM
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">
                  {startup.name} — {startup.role}
                </p>
                <a
                  href={startup.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-300 transition-colors hover:text-teal-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <span>getme-share.vercel.app</span>
                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Direct Social Links */}
            <div className="flex shrink-0 items-center gap-1.5">
              <a
                href={profile.github}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="GitHub profile"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition-colors hover:border-teal-300/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href={profile.linkedin}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="LinkedIn profile"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition-colors hover:border-teal-300/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Perforated Railway Ticket Divider with Edge Notches */}
        <div className="relative flex items-center" aria-hidden="true">
          <div className="-ml-2.5 h-4 w-4 shrink-0 rounded-full border-r border-white/20 bg-[#051022]" />
          <div className="h-px flex-1 border-t border-dashed border-white/25" />
          <div className="-mr-2.5 h-4 w-4 shrink-0 rounded-full border-l border-white/20 bg-[#051022]" />
        </div>

        {/* Lower Boarding Stub & Primary Actions */}
        <div className="relative bg-[#051226]/80 px-3.5 pb-3.5 pt-2.5 sm:px-4 sm:pb-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] italic text-slate-300">
              &ldquo;{boardingMeta.tagline}&rdquo;
            </p>

            {/* Decorative non-scannable railway stub barcode */}
            <div
              aria-hidden="true"
              className="flex h-5 shrink-0 items-end gap-[1.5px] opacity-65"
            >
              {BARCODE_BARS.slice(0, 22).map((bar) => (
                <span
                  key={bar.id}
                  className="rounded-[0.5px] bg-slate-200"
                  style={{
                    width: `${bar.width}px`,
                    height: bar.tall ? "100%" : "68%",
                  }}
                />
              ))}
            </div>
          </div>

          <div className="mt-2.5 flex flex-row gap-2">
            <button
              type="button"
              disabled={isBoarding}
              onClick={onBoardTrain}
              aria-label="Board the Train and start the RP Developer Express journey to About Central"
              className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-bold text-[#06152c] shadow-lg transition-all hover:bg-amber-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:text-sm"
            >
              <span>{isBoarding ? "Boarding..." : "Board the Train"}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenStandard}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/25 bg-white/[0.06] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:border-teal-300/60 hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:px-3.5 sm:text-sm"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-teal-300 sm:h-4 sm:w-4" aria-hidden="true" />
              <span className="sm:hidden">Standard</span>
              <span className="hidden sm:inline">View Standard Portfolio</span>
            </button>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}
