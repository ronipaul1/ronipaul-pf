import {
  education,
  profile,
  projects,
  skills,
  startup,
  type Project,
} from "../../data/profile";
import { ACTIVE_STATION_CONFIGS } from "../three/stations/stationConfig";

export type StationCardKind =
  | "home"
  | "about"
  | "education"
  | "experience"
  | "skills"
  | "projects"
  | "getme"
  | "ai"
  | "contact";

export interface StationCardDefinition {
  stationId: string;
  stationNumber: string;
  totalStations: string;
  stationName: string;
  platformNumber: string;
  subtitle: string;
  kind: StationCardKind;
  nextStationName: string | null;
  /** Desktop horizontal placement opposite the framed train nose based on arrival camera framing. */
  cardSide: "left" | "right";
}

const STATION_META_BY_ID: Record<
  string,
  { subtitle: string; kind: StationCardKind }
> = {
  "home-junction": { subtitle: "Developer Identity & Overview", kind: "home" },
  "about-central": { subtitle: "Story, Interests & Career Goals", kind: "about" },
  "education-junction": { subtitle: "Academic Qualifications", kind: "education" },
  "experience-terminal": { subtitle: "Experience", kind: "experience" },
  "tech-park": { subtitle: "Skills, Languages & Tools", kind: "skills" },
  "innovation-junction": { subtitle: "Selected Software Projects", kind: "projects" },
  "getme-startup": { subtitle: "Startup Flagship Showcase", kind: "getme" },
  "ai-innovation-hub": { subtitle: "AI-Assisted Development & Craft", kind: "ai" },
  "connect-terminal": { subtitle: "Contact & Social Channels", kind: "contact" },
};

const TOTAL_ACTIVE_STR = String(ACTIVE_STATION_CONFIGS.length).padStart(2, "0");

export const STATION_CARD_DEFINITIONS: readonly StationCardDefinition[] =
  ACTIVE_STATION_CONFIGS.map((cfg, idx) => {
    const meta = STATION_META_BY_ID[cfg.id] ?? {
      subtitle: cfg.secondaryName,
      kind: "home" as StationCardKind,
    };
    const numStr = String(idx + 1).padStart(2, "0");
    return {
      stationId: cfg.id,
      stationNumber: numStr,
      totalStations: TOTAL_ACTIVE_STR,
      stationName: cfg.stationName,
      platformNumber: cfg.platformNumber,
      subtitle: meta.subtitle,
      kind: meta.kind,
      nextStationName: cfg.nextStationName,
      // Camera on -1 platformSide frames train on the right half -> anchor card left;
      // Camera on +1 platformSide frames train on the left half -> anchor card right.
      cardSide: cfg.platformSide === -1 ? "left" : "right",
    };
  });

export const STATION_CARD_BY_ID: Record<string, StationCardDefinition> =
  Object.fromEntries(STATION_CARD_DEFINITIONS.map((def) => [def.stationId, def]));

export function getStationCardDefinition(stationId: string): StationCardDefinition {
  return STATION_CARD_BY_ID[stationId] ?? STATION_CARD_DEFINITIONS[0];
}

/** Authentic portfolio content recovered from active profile modules (with ApexPlanet claims removed). */
export const PORTFOLIO_STATION_CONTENT = {
  home: {
    name: profile.name,
    role: profile.role,
    specialty: profile.specialty,
    photo: profile.boardingPhoto,
    initials: profile.initials,
    location: profile.location,
    status: profile.status,
    currentRole: profile.currentRole,
    currentCompany: profile.currentCompany,
    intro:
      'I build modern web experiences with clean interfaces and solid fundamentals — and I like exploring AI-assisted, "vibe coded" workflows to move faster without losing craft.',
    resumeNote:
      "Full portfolio sections and direct contact are available both along the journey and in the Standard Portfolio view.",
  },
  about: {
    headline: "Who I am",
    paragraphs: [
      "I'm a BCA (Hons.) student at Brainware University, focused on frontend development. Most of what I know has come from building things, breaking them, fixing them, and constantly experimenting with new ways to turn ideas into working applications.",
      "Through full-stack web projects like FinTrack and VoltCart and building my peer-to-peer file-sharing platform GetMe, I focus on clean interfaces, solid engineering fundamentals, and shipping practical products.",
    ],
    careerGoal:
      "Looking for internship opportunities to keep building, learn from experienced developers, and contribute to real products.",
    interests: [
      "Frontend Development",
      "Modern Web Development",
      "AI-assisted Workflows",
      "Vibe Coding",
    ],
    facts: [
      { label: "Currently", value: "BCA (Hons.) Student" },
      { label: "University", value: education.institution },
      { label: "Based in", value: profile.location },
      { label: "Exploring", value: "AI-assisted / Vibe Coding" },
    ],
  },
  education: {
    degree: education.degree,
    institution: education.institution,
    period: education.period,
    focusSummary:
      "Undergraduate computer applications honors track alongside self-driven frontend architecture, full-stack web fundamentals, and deployment practice.",
  },
  experience: {
    title: "",
    company: "",
    period: "",
    description: "",
    responsibilities: [] as readonly string[],
  },
  skills: {
    groups: [
      { label: "Frontend", items: skills.frontend },
      { label: "Programming", items: skills.programming },
      { label: "Database", items: skills.database },
      {
        label: "Project Stack Tools",
        items: ["React", "Node.js", "Express", "Tailwind CSS", "Chart.js", "JWT", "OpenWeather API"],
      },
    ],
    focus: skills.focus,
  },
  projects: projects as readonly Project[],
  getme: {
    name: startup.name,
    role: startup.role,
    logo: startup.logo,
    url: startup.url,
    description:
      "A peer-to-peer file-sharing platform that enables users to transfer files directly between connected devices.",
    features: [
      "WebRTC peer-to-peer transfer",
      "QR code pairing",
      "Six-digit connection code",
      "Cross-device file sharing",
      "Encrypted transfers",
    ],
    builtWith: "WebRTC",
  },
  ai: {
    heading: "AI-Assisted Development & Vibe Coding",
    summary:
      'I explore AI-assisted, "vibe coded" workflows as a practical engineering partner — accelerating prototyping, experimentation, and problem-solving while making every architectural and technical decision myself.',
    practices: [
      "AI-assisted rapid UI prototyping paired with manual code review and refinement.",
      "Using AI partners to unblock edge cases while preserving clean frontend structure and TypeScript safety.",
      "Maintaining hands-on control over product decisions, state management, and performance across every project.",
    ],
    focusTags: skills.focus,
    note: "This portfolio does not invent standalone AI hackathons or unverified certifications; every workflow listed reflects real day-to-day practice across Roni's live projects.",
  },
  contact: {
    headline: "Let's talk",
    summary: "Open to internships and happy to hear from teams building interesting things.",
    email: profile.email,
    github: profile.github,
    linkedin: profile.linkedin,
    location: profile.location,
    status: profile.status,
  },
} as const;
