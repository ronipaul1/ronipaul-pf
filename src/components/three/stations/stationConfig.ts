import * as THREE from "three";
import { EXPERIENCE_STATION_ENABLED } from "../../../data/profile";

export type StationRoofType = "vaulted-arch" | "cantilever-wing" | "pavilion";
export type StationArchitecturalStyle =
  | "modern-indian"
  | "heritage-modern"
  | "tech-campus"
  | "business-district"
  | "it-park"
  | "innovation-hub"
  | "getme-startup"
  | "ai-research"
  | "connect-terminal";
export type StationSurroundingsPreset =
  | "home-plaza"
  | "about-bengal-park"
  | "education-campus"
  | "experience-district"
  | "tech-park"
  | "innovation-expo"
  | "getme-campus"
  | "ai-hub"
  | "connect-terminal";
export type PortfolioSectionId =
  | "home"
  | "about"
  | "education"
  | "experience"
  | "skills"
  | "projects"
  | "getme"
  | "ai"
  | "contact";

export interface StationArchitectureConfig {
  id: string;
  /** Toggle to include/exclude station from active route, navigation, and 3D rendering without deleting assets. */
  enabled?: boolean;
  code: string;
  stationName: string;
  secondaryName: string;
  hindiName: string;
  bengaliName: string;
  platformNumber: string;
  /** Route arc-length distance (meters) where the Front Driving Coach origin stops */
  stopDistance: number;
  /** Sequential stop index along the complete 9-station corridor (1..9) */
  phase5eStopOrder: number;
  previousStationId: string | null;
  nextStationId: string | null;
  previousStationName: string | null;
  nextStationName: string | null;
  portfolioSectionId: PortfolioSectionId;
  stationModelKey: StationSurroundingsPreset;
  /** Platform side relative to forward travel (+1 = +right, -1 = -right) */
  platformSide: 1 | -1;
  /** Vertical elevation of track/platform above surrounding ground datum (m) */
  elevationOffset: number;
  platformLength: number;
  platformWidth: number;
  canopyLength: number;
  /** Longitudinal offset of canopy relative to platform center (negative keeps front nose in daylight) */
  canopyOffsetZ: number;
  roofType: StationRoofType;
  architecturalStyle: StationArchitecturalStyle;
  surroundingsPreset: StationSurroundingsPreset;
  accentPrimary: string;
  accentSecondary: string;
  archColor: string;
  concourseWallColor: string;
  soffitColor: string;
  roofGlassColor: string;
  trimColor: string;
  hasFlagpoles: boolean;
  /** Optional canopy-fascia nameplate badge */
  outerCanopySignLabel?: string;
  /** Optional static path to original supplied GetMe logo asset (reserved for Phase 10) */
  getmeLogoUrl?: string;
  /** Departure or destination arrival board display properties */
  departureInfo: {
    trainName: string;
    status: string;
    nextStation: string;
    arrivalMessage?: string;
  };
  /** Layout density toggles */
  benchCount: number;
  planterCount: number;
  lightingWarmColor: string;
}

/**
 * Station 01 — Home Junction (Platform 01)
 */
export const HOME_JUNCTION_CONFIG: StationArchitectureConfig = {
  id: "home-junction",
  code: "PF-01",
  stationName: "Home Junction",
  secondaryName: "Origin Terminal",
  hindiName: "होम जंक्शन",
  bengaliName: "হোম জংশন",
  platformNumber: "01",
  stopDistance: 150,
  phase5eStopOrder: 1,
  previousStationId: null,
  nextStationId: "about-central",
  previousStationName: null,
  nextStationName: "About Central",
  portfolioSectionId: "home",
  stationModelKey: "home-plaza",
  platformSide: 1,
  elevationOffset: 0,
  platformLength: 124,
  platformWidth: 8.2,
  canopyLength: 92,
  canopyOffsetZ: -11,
  roofType: "vaulted-arch",
  architecturalStyle: "modern-indian",
  surroundingsPreset: "home-plaza",
  accentPrimary: "#092654",
  accentSecondary: "#0c8b82",
  archColor: "#d8dee8",
  concourseWallColor: "#eef2f6",
  soffitColor: "#c89b6c",
  roofGlassColor: "#a8d5f2",
  trimColor: "#edf1f7",
  hasFlagpoles: true,
  departureInfo: {
    trainName: "RP Developer Express",
    status: "At Platform",
    nextStation: "About Central",
  },
  benchCount: 8,
  planterCount: 10,
  lightingWarmColor: "#ffcb77",
};

/**
 * Station 02 — About Central (Platform 02)
 */
export const ABOUT_CENTRAL_CONFIG: StationArchitectureConfig = {
  id: "about-central",
  code: "PF-02",
  stationName: "About Central",
  secondaryName: "Personal Journey",
  hindiName: "अबाउट सेंट्रल",
  bengaliName: "অ্যাবাউট সেন্ট্রাল",
  platformNumber: "02",
  stopDistance: 740,
  phase5eStopOrder: 2,
  previousStationId: "home-junction",
  nextStationId: "education-junction",
  previousStationName: "Home Junction",
  nextStationName: "Education Junction",
  portfolioSectionId: "about",
  stationModelKey: "about-bengal-park",
  platformSide: -1,
  elevationOffset: 4.2,
  platformLength: 124,
  platformWidth: 8.2,
  canopyLength: 90,
  canopyOffsetZ: -10,
  roofType: "cantilever-wing",
  architecturalStyle: "heritage-modern",
  surroundingsPreset: "about-bengal-park",
  accentPrimary: "#7c2d12",
  accentSecondary: "#b55237",
  archColor: "#9c4a35",
  concourseWallColor: "#f3e8d6",
  soffitColor: "#b88252",
  roofGlassColor: "#b9dce8",
  trimColor: "#f4ead8",
  hasFlagpoles: false,
  departureInfo: {
    trainName: "RP Developer Express",
    status: "Scheduled Stop",
    nextStation: "Education Junction",
  },
  benchCount: 8,
  planterCount: 12,
  lightingWarmColor: "#ffd28a",
};

/**
 * Station 03 — Education Junction (Platform 03)
 */
export const EDUCATION_JUNCTION_CONFIG: StationArchitectureConfig = {
  id: "education-junction",
  code: "PF-03",
  stationName: "Education Junction",
  secondaryName: "University Campus",
  hindiName: "एजुकेशन जंक्शन",
  bengaliName: "এডুকেশন জংশন",
  platformNumber: "03",
  stopDistance: 1320,
  phase5eStopOrder: 3,
  previousStationId: "about-central",
  nextStationId: "experience-terminal",
  previousStationName: "About Central",
  nextStationName: "Experience Terminal",
  portfolioSectionId: "education",
  stationModelKey: "education-campus",
  platformSide: 1,
  elevationOffset: 0,
  platformLength: 124,
  platformWidth: 8.2,
  canopyLength: 92,
  canopyOffsetZ: -11,
  roofType: "pavilion",
  architecturalStyle: "tech-campus",
  surroundingsPreset: "education-campus",
  accentPrimary: "#0f2d56",
  accentSecondary: "#0d9488",
  archColor: "#cbd5e1",
  concourseWallColor: "#f1f4f8",
  soffitColor: "#bf9568",
  roofGlassColor: "#bae0f5",
  trimColor: "#f8fafc",
  hasFlagpoles: false,
  departureInfo: {
    trainName: "RP Developer Express",
    status: "Scheduled Stop",
    nextStation: "Experience Terminal",
  },
  benchCount: 8,
  planterCount: 10,
  lightingWarmColor: "#ffcf7d",
};

/**
 * Station 04 — Experience Terminal (Platform 04)
 */
export const EXPERIENCE_TERMINAL_CONFIG: StationArchitectureConfig = {
  id: "experience-terminal",
  enabled: EXPERIENCE_STATION_ENABLED,
  code: "PF-04",
  stationName: "Experience Terminal",
  secondaryName: "Corporate & Career Hub",
  hindiName: "एक्सपीरियंस टर्मिनल",
  bengaliName: "এক্সপেরিয়েন্স টার্মিনাল",
  platformNumber: "04",
  stopDistance: 1910,
  phase5eStopOrder: 4,
  previousStationId: "education-junction",
  nextStationId: "tech-park",
  previousStationName: "Education Junction",
  nextStationName: "Tech Park",
  portfolioSectionId: "experience",
  stationModelKey: "experience-district",
  platformSide: 1,
  elevationOffset: 0,
  platformLength: 124,
  platformWidth: 8.2,
  canopyLength: 92,
  canopyOffsetZ: -11,
  roofType: "vaulted-arch",
  architecturalStyle: "business-district",
  surroundingsPreset: "experience-district",
  accentPrimary: "#0a274d",
  accentSecondary: "#0f766e",
  archColor: "#dbe2eb",
  concourseWallColor: "#f4f6f9",
  soffitColor: "#cfa274",
  roofGlassColor: "#a7d8f0",
  trimColor: "#f8fafc",
  hasFlagpoles: true,
  outerCanopySignLabel: "04 | EXPERIENCE TERMINAL",
  departureInfo: {
    trainName: "RP Developer Express",
    status: "Scheduled Stop",
    nextStation: "Tech Park",
  },
  benchCount: 8,
  planterCount: 10,
  lightingWarmColor: "#ffcf7d",
};

/**
 * Station 05 — Tech Park (Platform 05)
 */
export const TECH_PARK_CONFIG: StationArchitectureConfig = {
  id: "tech-park",
  code: "PF-05",
  stationName: "Tech Park",
  secondaryName: "Engineering & Skills Hub",
  hindiName: "टेक पार्क",
  bengaliName: "টেক পার্ক",
  platformNumber: "05",
  stopDistance: 2500,
  phase5eStopOrder: 5,
  previousStationId: "experience-terminal",
  nextStationId: "innovation-junction",
  previousStationName: "Experience Terminal",
  nextStationName: "Innovation Junction",
  portfolioSectionId: "skills",
  stationModelKey: "tech-park",
  platformSide: 1,
  elevationOffset: 0,
  platformLength: 124,
  platformWidth: 8.2,
  canopyLength: 92,
  canopyOffsetZ: -11,
  roofType: "pavilion",
  architecturalStyle: "it-park",
  surroundingsPreset: "tech-park",
  accentPrimary: "#0d2b52",
  accentSecondary: "#0d9488",
  archColor: "#d5dde8",
  concourseWallColor: "#eef3f8",
  soffitColor: "#c5986b",
  roofGlassColor: "#9ed7ee",
  trimColor: "#f1f5f9",
  hasFlagpoles: true,
  outerCanopySignLabel: "05 | TECH PARK",
  departureInfo: {
    trainName: "RP Developer Express",
    status: "Scheduled Stop",
    nextStation: "Innovation Junction",
  },
  benchCount: 8,
  planterCount: 10,
  lightingWarmColor: "#ffd284",
};

/**
 * Station 06 — Innovation Junction (Platform 06)
 */
export const INNOVATION_JUNCTION_CONFIG: StationArchitectureConfig = {
  id: "innovation-junction",
  code: "PF-06",
  stationName: "Innovation Junction",
  secondaryName: "Project Exhibition Plaza",
  hindiName: "इनोवेशन जंक्शन",
  bengaliName: "ইনোভেশন জংশন",
  platformNumber: "06",
  stopDistance: 3090,
  phase5eStopOrder: 6,
  previousStationId: "tech-park",
  nextStationId: "getme-startup",
  previousStationName: "Tech Park",
  nextStationName: "GetMe Startup Junction",
  portfolioSectionId: "projects",
  stationModelKey: "innovation-expo",
  platformSide: 1,
  elevationOffset: 0,
  platformLength: 124,
  platformWidth: 8.2,
  canopyLength: 92,
  canopyOffsetZ: -11,
  roofType: "cantilever-wing",
  architecturalStyle: "innovation-hub",
  surroundingsPreset: "innovation-expo",
  accentPrimary: "#092654",
  accentSecondary: "#148f77",
  archColor: "#dce3ec",
  concourseWallColor: "#f5f7fa",
  soffitColor: "#cf9e6e",
  roofGlassColor: "#addaf2",
  trimColor: "#ffffff",
  hasFlagpoles: true,
  outerCanopySignLabel: "06 | INNOVATION JUNCTION",
  departureInfo: {
    trainName: "RP Developer Express",
    status: "Scheduled Stop",
    nextStation: "GetMe Startup Junction",
  },
  benchCount: 8,
  planterCount: 10,
  lightingWarmColor: "#ffd280",
};

/**
 * Station 07 — GetMe Startup Junction (Platform 07)
 */
export const GETME_STARTUP_CONFIG: StationArchitectureConfig = {
  id: "getme-startup",
  code: "PF-07",
  stationName: "GetMe Startup Junction",
  secondaryName: "Startup Headquarters · P2P File Sharing",
  hindiName: "गेटमी स्टार्टअप जंक्शन",
  bengaliName: "গেটমি স্টার্টআপ জংশন",
  platformNumber: "07",
  stopDistance: 3680,
  phase5eStopOrder: 7,
  previousStationId: "innovation-junction",
  nextStationId: "ai-innovation-hub",
  previousStationName: "Innovation Junction",
  nextStationName: "AI Innovation Hub",
  portfolioSectionId: "getme",
  stationModelKey: "getme-campus",
  platformSide: 1,
  elevationOffset: 0,
  platformLength: 124,
  platformWidth: 8.2,
  canopyLength: 92,
  canopyOffsetZ: -11,
  roofType: "vaulted-arch",
  architecturalStyle: "getme-startup",
  surroundingsPreset: "getme-campus",
  accentPrimary: "#0b2454",
  accentSecondary: "#5b4fe9",
  archColor: "#dce3ed",
  concourseWallColor: "#f4f6fa",
  soffitColor: "#cfa274",
  roofGlassColor: "#a7d8f0",
  trimColor: "#f8fafc",
  hasFlagpoles: true,
  outerCanopySignLabel: "07 | GETME STARTUP JUNCTION",
  departureInfo: {
    trainName: "RP Developer Express",
    status: "Scheduled Stop",
    nextStation: "AI Innovation Hub",
  },
  benchCount: 8,
  planterCount: 10,
  lightingWarmColor: "#ffcf7d",
};

/**
 * Station 08 — AI Innovation Hub (Platform 08)
 */
export const AI_INNOVATION_HUB_CONFIG: StationArchitectureConfig = {
  id: "ai-innovation-hub",
  code: "PF-08",
  stationName: "AI Innovation Hub",
  secondaryName: "AI-Assisted Development & R&D",
  hindiName: "एआई इनोवेशन हब",
  bengaliName: "এআই ইনোভেশন হাব",
  platformNumber: "08",
  stopDistance: 4270,
  phase5eStopOrder: 8,
  previousStationId: "getme-startup",
  nextStationId: "connect-terminal",
  previousStationName: "GetMe Startup Junction",
  nextStationName: "Connect Terminal",
  portfolioSectionId: "ai",
  stationModelKey: "ai-hub",
  platformSide: 1,
  elevationOffset: 0,
  platformLength: 124,
  platformWidth: 8.2,
  canopyLength: 92,
  canopyOffsetZ: -11,
  roofType: "pavilion",
  architecturalStyle: "ai-research",
  surroundingsPreset: "ai-hub",
  accentPrimary: "#0d2a56",
  accentSecondary: "#3b82f6",
  archColor: "#d6dee8",
  concourseWallColor: "#f1f5f9",
  soffitColor: "#c5986b",
  roofGlassColor: "#a4d7ef",
  trimColor: "#f8fafc",
  hasFlagpoles: true,
  outerCanopySignLabel: "08 | AI INNOVATION HUB",
  departureInfo: {
    trainName: "RP Developer Express",
    status: "Scheduled Stop",
    nextStation: "Connect Terminal",
  },
  benchCount: 8,
  planterCount: 10,
  lightingWarmColor: "#ffd284",
};

/**
 * Station 09 — Connect Terminal (Platform 09)
 */
export const CONNECT_TERMINAL_CONFIG: StationArchitectureConfig = {
  id: "connect-terminal",
  code: "PF-09",
  stationName: "Connect Terminal",
  secondaryName: "Destination & Collaboration Hub",
  hindiName: "कनेक्ट टर्मिनल",
  bengaliName: "কানেক্ট টার্মিনাল",
  platformNumber: "09",
  stopDistance: 4860,
  phase5eStopOrder: 9,
  previousStationId: "ai-innovation-hub",
  nextStationId: null,
  previousStationName: "AI Innovation Hub",
  nextStationName: null,
  portfolioSectionId: "contact",
  stationModelKey: "connect-terminal",
  platformSide: 1,
  elevationOffset: 0,
  platformLength: 124,
  platformWidth: 8.2,
  canopyLength: 96,
  canopyOffsetZ: -9,
  roofType: "vaulted-arch",
  architecturalStyle: "connect-terminal",
  surroundingsPreset: "connect-terminal",
  accentPrimary: "#092654",
  accentSecondary: "#0c8b82",
  archColor: "#e4e9f0",
  concourseWallColor: "#f8fafc",
  soffitColor: "#d4a574",
  roofGlassColor: "#b4e0f5",
  trimColor: "#ffffff",
  hasFlagpoles: true,
  outerCanopySignLabel: "09 | CONNECT TERMINAL",
  departureInfo: {
    trainName: "RP Developer Express",
    status: "Destination Reached",
    nextStation: "Journey Completed",
    arrivalMessage: "Let's build something together.",
  },
  benchCount: 10,
  planterCount: 12,
  lightingWarmColor: "#ffd480",
};

/** Authoritative ordered list of all station configurations (including temporarily disabled stations) */
export const ALL_STATION_CONFIGS: StationArchitectureConfig[] = [
  HOME_JUNCTION_CONFIG,
  ABOUT_CENTRAL_CONFIG,
  EDUCATION_JUNCTION_CONFIG,
  EXPERIENCE_TERMINAL_CONFIG,
  TECH_PARK_CONFIG,
  INNOVATION_JUNCTION_CONFIG,
  GETME_STARTUP_CONFIG,
  AI_INNOVATION_HUB_CONFIG,
  CONNECT_TERMINAL_CONFIG,
];

/** Active circular loop stations with sequential 01..08 numbering & dynamic next-station signage */
export const ACTIVE_STATION_CONFIGS: StationArchitectureConfig[] = ALL_STATION_CONFIGS
  .filter((cfg) => cfg.enabled !== false)
  .map((cfg, idx, arr) => {
    const num = String(idx + 1).padStart(2, "0");
    const prev = arr[(idx - 1 + arr.length) % arr.length];
    const next = arr[(idx + 1) % arr.length];
    return {
      ...cfg,
      enabled: true,
      code: `PF-${num}`,
      platformNumber: num,
      phase5eStopOrder: idx + 1,
      previousStationId: prev.id,
      nextStationId: next.id,
      previousStationName: prev.stationName,
      nextStationName: next.stationName,
      outerCanopySignLabel: cfg.outerCanopySignLabel
        ? cfg.outerCanopySignLabel.replace(/^\d+/, num)
        : undefined,
      departureInfo: {
        ...cfg.departureInfo,
        nextStation: next.stationName,
      },
    };
  });

export const STATION_CONFIG_BY_ID: Record<string, StationArchitectureConfig> = Object.fromEntries([
  ...ALL_STATION_CONFIGS.map((cfg) => [cfg.id, cfg]),
  ...ACTIVE_STATION_CONFIGS.map((cfg) => [cfg.id, cfg]),
]);

/**
 * Generates the smooth steel arch curve spanning from the outer platform column base
 * up over the platform and track canopy overhang while clearing the 5.85m OHE wire.
 */
export function buildStationArchCurve(config: StationArchitectureConfig): THREE.CatmullRomCurve3 {
  const { platformWidth, platformSide, roofType } = config;
  const s = platformSide;
  const outerColX = s * (platformWidth * 0.5 - 0.55);
  const trackOverhangX = -s * (platformWidth * 0.5 + 2.55);

  if (roofType === "cantilever-wing") {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(outerColX, 1.12, 0),
      new THREE.Vector3(outerColX * 0.96, 5.15, 0),
      new THREE.Vector3(s * 0.65, 7.65, 0),
      new THREE.Vector3(-s * 2.5, 8.2, 0),
      new THREE.Vector3(trackOverhangX, 7.65, 0),
    ]);
  }

  if (roofType === "pavilion") {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(outerColX, 1.12, 0),
      new THREE.Vector3(outerColX, 5.35, 0),
      new THREE.Vector3(s * 1.5, 8.0, 0),
      new THREE.Vector3(-s * 2.3, 8.25, 0),
      new THREE.Vector3(trackOverhangX, 7.85, 0),
    ]);
  }

  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(outerColX, 1.12, 0),
    new THREE.Vector3(outerColX * 0.98, 4.85, 0),
    new THREE.Vector3(s * (platformWidth * 0.25), 7.65, 0),
    new THREE.Vector3(-s * 1.1, 8.65, 0),
    new THREE.Vector3(trackOverhangX * 0.72, 8.15, 0),
    new THREE.Vector3(trackOverhangX, 7.15, 0),
  ]);
}
