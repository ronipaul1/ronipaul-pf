import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Code2,
  Cpu,
  ExternalLink,
  FileText,
  Github,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  X,
} from "lucide-react";
import { ConnectContactForm } from "./ConnectContactForm";
import {
  getStationCardDefinition,
  PORTFOLIO_STATION_CONTENT,
  type StationCardDefinition,
} from "./stationCardData";

interface StationArrivalCardProps {
  stationId: string;
  reducedMotion: boolean;
  onClose: () => void;
  onContinueJourney: () => void;
  onRestartJourney?: () => void;
  onOpenStandard: (sectionHash?: string) => void;
}

function StationContentBody({
  def,
  onOpenStandard,
  showContactForm,
  onOpenContactForm,
  onCloseContactForm,
}: {
  def: StationCardDefinition;
  onOpenStandard: (sectionHash?: string) => void;
  showContactForm: boolean;
  onOpenContactForm: () => void;
  onCloseContactForm: () => void;
}) {
  const [avatarError, setAvatarError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  switch (def.kind) {
    case "home": {
      const c = PORTFOLIO_STATION_CONTENT.home;
      return (
        <div className="space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="h-18 w-16 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#0d2847] shadow-md">
              {!avatarError ? (
                <img
                  src={c.photo}
                  alt="Roni Paul"
                  onError={() => setAvatarError(true)}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-display text-lg font-bold text-teal-300">
                  {c.initials}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-xl font-bold text-white">{c.name}</h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-teal-400/35 bg-teal-400/12 px-2 py-0.5 text-[11px] font-medium text-teal-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-400" aria-hidden="true" />
                  {c.status}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-teal-300">{c.specialty}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0 text-teal-300" strokeWidth={1.75} aria-hidden="true" />
                  {c.currentRole} @ {c.currentCompany}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
                  {c.location}
                </span>
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-200">{c.intro}</p>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-xs text-slate-300">
            <div className="flex items-center gap-2 font-semibold text-white">
              <FileText className="h-4 w-4 shrink-0 text-teal-300" strokeWidth={1.75} aria-hidden="true" />
              <span>Portfolio &amp; Resume Note</span>
            </div>
            <p className="mt-1.5 leading-relaxed">{c.resumeNote}</p>
            <button
              type="button"
              onClick={() => onOpenStandard("#home")}
              className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-300 transition-colors hover:text-teal-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
            >
              <span>Open Standard Portfolio</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      );
    }

    case "about": {
      const c = PORTFOLIO_STATION_CONTENT.about;
      return (
        <div className="space-y-4">
          <div className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            {c.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {c.facts.map((fact) => (
              <div
                key={fact.label}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"
              >
                <span className="block mono text-[10px] uppercase tracking-wider text-teal-300">
                  {fact.label}
                </span>
                <span className="mt-1 block text-xs font-semibold text-white">{fact.value}</span>
              </div>
            ))}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Interests &amp; Direction
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{c.careerGoal}</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {c.interests.map((item) => (
                <span
                  key={item}
                  className="rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1 text-xs text-slate-200"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case "education": {
      const c = PORTFOLIO_STATION_CONTENT.education;
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 shrink-0 text-teal-300" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-white">{c.degree}</h3>
              </div>
              <span className="rounded-full border border-teal-400/35 bg-teal-400/12 px-2.5 py-0.5 mono text-[11px] text-teal-200">
                {c.period}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-teal-300">{c.institution}</p>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-200">{c.focusSummary}</p>
          </div>
        </div>
      );
    }

    case "experience": {
      const c = PORTFOLIO_STATION_CONTENT.experience;
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 shrink-0 text-teal-300" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-white">{c.title}</h3>
              </div>
              <span className="rounded-full border border-teal-400/35 bg-teal-400/12 px-2.5 py-0.5 mono text-[11px] text-teal-200">
                {c.period}
              </span>
            </div>
            <p className="mt-1 text-sm font-semibold text-teal-300">{c.company}</p>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-200">{c.description}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Responsibilities
            </p>
            <ul className="mt-2 space-y-2">
              {c.responsibilities.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-200">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      );
    }

    case "skills": {
      const c = PORTFOLIO_STATION_CONTENT.skills;
      return (
        <div className="space-y-3.5">
          {c.groups.map((group) => (
            <div
              key={group.label}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
            >
              <p className="mono text-[10px] uppercase tracking-widest text-teal-300">
                {group.label}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-white"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}

          <div className="rounded-2xl border border-teal-400/20 bg-teal-400/[0.06] p-3.5">
            <p className="mono text-[10px] uppercase tracking-widest text-teal-300">
              Focus Areas
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {c.focus.map((item) => (
                <span
                  key={item}
                  className="rounded-lg border border-teal-300/25 bg-[#0a2138] px-2.5 py-1 text-xs text-teal-100"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case "projects": {
      const list = PORTFOLIO_STATION_CONTENT.projects;
      return (
        <div className="space-y-3">
          {list.map((proj) => (
            <article
              key={proj.id}
              className="rounded-2xl border border-white/12 bg-white/[0.04] p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="mono text-[10px] uppercase tracking-widest text-teal-300">
                    {proj.tag}
                  </span>
                  <h3 className="mt-0.5 font-display text-base font-bold text-white">
                    {proj.name}
                  </h3>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={proj.demoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 rounded-lg border border-teal-400/35 bg-teal-400/12 px-2.5 py-1 text-[11px] font-semibold text-teal-200 transition-colors hover:bg-teal-400/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
                  >
                    <span>Live</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  {proj.repoUrl && (
                    <a
                      href={proj.repoUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={`${proj.name} source code on GitHub`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition-colors hover:border-teal-300/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
                    >
                      <Github className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-300">{proj.description}</p>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {proj.tech.map((t) => (
                  <span
                    key={t}
                    className="mono rounded-md border border-white/10 bg-[#081a2d] px-2 py-0.5 text-[10px] text-slate-200"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      );
    }

    case "getme": {
      const g = PORTFOLIO_STATION_CONTENT.getme;
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[22%] border border-white/15 bg-[#07182d] shadow-md">
              {!logoError ? (
                <img
                  src={g.logo}
                  alt="GetMe logo"
                  onError={() => setLogoError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-display text-lg font-bold text-indigo-300">
                  GM
                </div>
              )}
            </div>
            <div className="border-l border-white/15 pl-3.5">
              <h3 className="font-display text-2xl font-bold tracking-tight text-white">
                {g.name}
              </h3>
              <p className="text-sm text-slate-300">{g.role}</p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-200">{g.description}</p>

          <div>
            <p className="text-sm font-semibold text-teal-300">Key features</p>
            <ul className="mt-2 space-y-2">
              {g.features.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-200">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" aria-hidden="true" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-2 border-t border-white/10 pt-3 text-xs text-slate-300">
            <Code2 className="h-4 w-4 shrink-0 text-teal-300" strokeWidth={1.75} aria-hidden="true" />
            <span>Built with</span>
            <span className="font-semibold text-white">{g.builtWith}</span>
          </div>
        </div>
      );
    }

    case "ai": {
      const a = PORTFOLIO_STATION_CONTENT.ai;
      return (
        <div className="space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 shrink-0 text-teal-300" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-white">{a.heading}</h3>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{a.summary}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Workflow Practice
            </p>
            <ul className="mt-2 space-y-2">
              {a.practices.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-200">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" aria-hidden="true" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {a.focusTags.map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-teal-300/25 bg-teal-400/10 px-2.5 py-1 text-xs text-teal-100"
              >
                {tag}
              </span>
            ))}
          </div>

          <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-[11px] leading-relaxed text-slate-300">
            {a.note}
          </p>
        </div>
      );
    }

    case "contact": {
      if (showContactForm) {
        return <ConnectContactForm onBack={onCloseContactForm} />;
      }

      const c = PORTFOLIO_STATION_CONTENT.contact;
      return (
        <div className="space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl font-bold text-white">{c.headline}</h3>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-400/12 px-2.5 py-0.5 text-[11px] font-medium text-teal-300">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" aria-hidden="true" />
                {c.status}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{c.summary}</p>
          </div>

          <div className="space-y-2.5">
            <a
              href={`mailto:${c.email}`}
              className="flex items-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] p-3 text-sm text-white transition-colors hover:border-teal-300/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
            >
              <Mail className="h-4 w-4 shrink-0 text-teal-300" strokeWidth={1.75} aria-hidden="true" />
              <span className="truncate font-medium">{c.email}</span>
            </a>

            <a
              href={c.github}
              target="_blank"
              rel="noreferrer noopener"
              className="flex items-center justify-between rounded-2xl border border-white/12 bg-white/[0.04] p-3 text-sm text-white transition-colors hover:border-teal-300/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
            >
              <span className="flex items-center gap-3">
                <Github className="h-4 w-4 shrink-0 text-teal-300" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-medium">GitHub · ronipaul1</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
            </a>

            <a
              href={c.linkedin}
              target="_blank"
              rel="noreferrer noopener"
              className="flex items-center justify-between rounded-2xl border border-white/12 bg-white/[0.04] p-3 text-sm text-white transition-colors hover:border-teal-300/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
            >
              <span className="flex items-center gap-3">
                <Linkedin className="h-4 w-4 shrink-0 text-teal-300" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-medium">LinkedIn · roni-paul-dev</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
            </a>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-300">
              <MapPin className="h-4 w-4 shrink-0 text-teal-300" strokeWidth={1.75} aria-hidden="true" />
              <span>{c.location}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenContactForm}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-teal-400/35 bg-teal-400/12 px-4 py-2.5 text-xs font-semibold text-teal-200 transition-colors hover:bg-teal-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Open Contact Form</span>
          </button>
        </div>
      );
    }
  }
}

/**
 * Reusable Phase 8 station arrival card displayed smoothly when the train comes
 * to a complete stop at any of the 9 stations. Renders as a spacious right-hand
 * glass card on desktop and an expandable bottom sheet on mobile viewports.
 */
export function StationArrivalCard({
  stationId,
  reducedMotion,
  onClose,
  onContinueJourney,
  onOpenStandard,
}: StationArrivalCardProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [contactFormStationId, setContactFormStationId] = useState<string | null>(null);
  const def = getStationCardDefinition(stationId);
  const isGetMe = def.kind === "getme";
  const showContactForm = def.kind === "contact" && contactFormStationId === def.stationId;
  const sidePositionClass =
    def.cardSide === "left"
      ? "md:left-6 md:right-auto lg:left-10"
      : "md:right-6 md:left-auto lg:right-10";

  return (
    <motion.div
      key={def.stationId}
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.985 }}
      transition={{ duration: reducedMotion ? 0.08 : 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center md:inset-x-auto md:top-[11rem] md:bottom-6 md:items-center xl:top-[6.25rem] ${sidePositionClass}`}
    >
      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby="station-card-title"
        className={`pointer-events-auto relative flex w-full flex-col overflow-hidden border border-white/15 bg-[#0a1d32]/92 text-slate-100 shadow-[0_24px_60px_rgba(2,10,24,0.7)] backdrop-blur-xl transition-[max-height] duration-300 rounded-t-3xl md:w-[412px] md:max-h-full md:rounded-3xl lg:w-[438px] ${
          mobileExpanded ? "max-h-[82dvh]" : "max-h-[48dvh]"
        }`}
      >
        {/* Mobile Expandable Bottom Sheet Handle */}
        <div className="flex justify-center pt-2.5 md:hidden">
          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            aria-expanded={mobileExpanded}
            aria-label={mobileExpanded ? "Collapse station sheet" : "Expand station sheet"}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-0.5 text-[10px] font-medium text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
          >
            <span className="h-1 w-6 rounded-full bg-white/40" aria-hidden="true" />
            {mobileExpanded ? (
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Card Header: Station Index + Close */}
        <div className="shrink-0 px-5 pb-3 pt-3 sm:px-6 sm:pt-5">
          <div className="flex items-center justify-between gap-2">
            <span className="mono text-xs font-medium tracking-wider text-slate-300">
              {def.stationNumber} / {def.totalStations}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${def.stationName} card`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <h2
            id="station-card-title"
            className="mt-1 font-display text-2xl font-bold tracking-tight text-white"
          >
            {def.stationName}
          </h2>
          <p className="mt-0.5 text-xs text-slate-300/90">
            Platform {def.platformNumber} · {def.subtitle}
          </p>
        </div>

        {/* Scrollable Station Content */}
        <div className="card-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-1.5 sm:px-6">
          <StationContentBody
            key={def.stationId}
            def={def}
            onOpenStandard={onOpenStandard}
            showContactForm={showContactForm}
            onOpenContactForm={() => setContactFormStationId(def.stationId)}
            onCloseContactForm={() => setContactFormStationId(null)}
          />
        </div>

        {/* Sticky Footer Actions */}
        <div className="shrink-0 border-t border-white/10 bg-[#081729]/85 px-5 pb-[calc(0.9rem+env(safe-area-inset-bottom))] pt-3.5 sm:px-6 sm:pb-5">
          {isGetMe ? (
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <a
                href={PORTFOLIO_STATION_CONTENT.getme.url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2dd4bf] px-4 py-2.5 text-sm font-bold text-[#052028] shadow-[0_8px_24px_rgba(45,212,191,0.3)] transition-colors hover:bg-[#5eead4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Visit GetMe</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onContinueJourney}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-teal-300/60 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
              >
                <span>Continue journey</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={onContinueJourney}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2dd4bf] px-4 py-2.5 text-sm font-bold text-[#052028] shadow-[0_8px_24px_rgba(45,212,191,0.28)] transition-colors hover:bg-[#5eead4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Continue journey</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-teal-300/60 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
              >
                <span>Close</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </motion.div>
  );
}
