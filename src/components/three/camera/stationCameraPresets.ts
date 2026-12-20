import { PORTFOLIO_STATIONS } from "../route/stationDefinitions";
import { STATION_CONFIG_BY_ID } from "../stations/stationConfig";
import type { CameraFrameSpec } from "./cameraConfig";

export interface StationCameraPreset extends CameraFrameSpec {
  stationId: string;
  /** Distance ahead of station stopping point where Cinematic Auto begins arrival framing. */
  arrivalTriggerDistance: number;
  /** Preferred side (+1 platform side, -1 opposite track side) encoded via sign. */
  frameNote: string;
}

/**
 * Authoritative arrival & stopped framing presets for all nine portfolio stations.
 * Offsets are defined relative to the stopped lead coach (`leadPosition` / `leadForward` / route right):
 * - Forward offsets place the camera safely clear in front of the canopy roof overhang (~35m from platform center)
 * - Lateral offsets are automatically mirrored for stations whose platform is on the -1 side (Station 02)
 * - Target biases toward the platform canopy, station sign, and landmark campus while leaving breathing room
 *   on one viewport edge for future Phase 8+ information panels.
 */
const STATION_PRESET_MAP: Record<string, StationCameraPreset> = {
  "home-junction": {
    stationId: "home-junction",
    forwardOffset: 26.5,
    lateralOffset: 11.4,
    heightOffset: 5.9,
    targetForwardOffset: -16.0,
    targetLateralOffset: 5.6,
    targetHeightOffset: 2.0,
    fov: 40,
    arrivalTriggerDistance: 130,
    frameNote: "Grand terminal 3/4 view framing nose, Platform 01 canopy, clock & boarding pass margin",
  },
  "about-central": {
    stationId: "about-central",
    forwardOffset: 26.5,
    lateralOffset: -11.4,
    heightOffset: 5.8,
    targetForwardOffset: -17.0,
    targetLateralOffset: -4.2,
    targetHeightOffset: 1.9,
    fov: 40,
    arrivalTriggerDistance: 125,
    frameNote: "Terracotta Bengal heritage station & garden pond left, bullet train cleanly framed right",
  },
  "education-junction": {
    stationId: "education-junction",
    forwardOffset: 26.5,
    lateralOffset: 11.8,
    heightOffset: 6.1,
    targetForwardOffset: -18.5,
    targetLateralOffset: 6.8,
    targetHeightOffset: 2.3,
    fov: 41,
    arrivalTriggerDistance: 125,
    frameNote: "University-inspired campus & Platform 03 framing with open academic courtyard",
  },
  "experience-terminal": {
    stationId: "experience-terminal",
    forwardOffset: 26.5,
    lateralOffset: 11.6,
    heightOffset: 6.0,
    targetForwardOffset: -18.0,
    targetLateralOffset: 6.5,
    targetHeightOffset: 2.3,
    fov: 41,
    arrivalTriggerDistance: 125,
    frameNote: "Corporate glass district and Platform 04 sleek arrival frame",
  },
  "tech-park": {
    stationId: "tech-park",
    forwardOffset: 27.0,
    lateralOffset: 12.0,
    heightOffset: 6.2,
    targetForwardOffset: -19.5,
    targetLateralOffset: 7.0,
    targetHeightOffset: 2.4,
    fov: 41,
    arrivalTriggerDistance: 125,
    frameNote: "IT Campus towers, landscaped courtyard & Platform 05 framing",
  },
  "innovation-junction": {
    stationId: "innovation-junction",
    forwardOffset: 27.5,
    lateralOffset: 12.4,
    heightOffset: 6.2,
    targetForwardOffset: -20.5,
    targetLateralOffset: 7.8,
    targetHeightOffset: 2.4,
    fov: 42,
    arrivalTriggerDistance: 130,
    frameNote: "Exhibition pavilions, showcase kiosks & Platform 06 wide plaza frame",
  },
  "getme-startup": {
    stationId: "getme-startup",
    forwardOffset: 28.5,
    lateralOffset: 13.0,
    heightOffset: 6.6,
    targetForwardOffset: -21.0,
    targetLateralOffset: 9.2,
    targetHeightOffset: 2.9,
    fov: 42,
    arrivalTriggerDistance: 135,
    frameNote: "Reveals Platform 07 signage, RP Developer Express nose & GetMe Startup Headquarters",
  },
  "ai-innovation-hub": {
    stationId: "ai-innovation-hub",
    forwardOffset: 27.5,
    lateralOffset: 12.5,
    heightOffset: 6.4,
    targetForwardOffset: -20.5,
    targetLateralOffset: 8.2,
    targetHeightOffset: 2.7,
    fov: 41,
    arrivalTriggerDistance: 130,
    frameNote: "AI R&D campus, sculptural observatory & Platform 08 arrival frame",
  },
  "connect-terminal": {
    stationId: "connect-terminal",
    forwardOffset: 30.0,
    lateralOffset: 14.2,
    heightOffset: 7.1,
    targetForwardOffset: -22.5,
    targetLateralOffset: 10.6,
    targetHeightOffset: 3.1,
    fov: 43,
    arrivalTriggerDistance: 145,
    frameNote: "Grand Connect Terminal wings, welcome fountain, city skyline & final arrival framing",
  },
};

export const ORDERED_STATION_CAMERA_PRESETS: readonly StationCameraPreset[] =
  PORTFOLIO_STATIONS.map((station) => {
    const preset = STATION_PRESET_MAP[station.id] ?? STATION_PRESET_MAP["home-junction"];
    const arch = STATION_CONFIG_BY_ID[station.id];
    // Guarantee arrival lateral framing remains aligned with the actual platformSide
    const absLat = Math.abs(preset.lateralOffset);
    const absTargetLat = Math.abs(preset.targetLateralOffset);
    const side = arch?.platformSide ?? station.platformSide;
    return {
      ...preset,
      stationId: station.id,
      lateralOffset: side * absLat,
      targetLateralOffset: side * absTargetLat,
    };
  });

export function getStationCameraPreset(stationIndex: number): StationCameraPreset {
  const clamped = Math.max(0, Math.min(ORDERED_STATION_CAMERA_PRESETS.length - 1, stationIndex));
  return ORDERED_STATION_CAMERA_PRESETS[clamped];
}
