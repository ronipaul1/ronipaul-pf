import * as THREE from "three";

export type CameraMode =
  | "auto"
  | "chase"
  | "front"
  | "side"
  | "cabin"
  | "birdseye"
  | "free";

export type TravelSubShot = "chase" | "side" | "birdseye" | "front";

export interface CameraModeOption {
  id: CameraMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const CAMERA_MODE_OPTIONS: readonly CameraModeOption[] = [
  {
    id: "auto",
    label: "Cinematic Auto",
    shortLabel: "Auto",
    description: "Adaptive journey director transitioning smoothly across stations and vistas",
  },
  {
    id: "chase",
    label: "Chase View",
    shortLabel: "Chase",
    description: "Third-person high-speed tracking view behind the lead coach roof",
  },
  {
    id: "front",
    label: "Front Cinematic",
    shortLabel: "Front",
    description: "Dynamic low three-quarter perspective facing the aerodynamic nose",
  },
  {
    id: "side",
    label: "Side Tracking",
    shortLabel: "Side",
    description: "Parallel broadside view highlighting coaches, livery, and Indian scenery",
  },
  {
    id: "cabin",
    label: "Driver's Cabin",
    shortLabel: "Cabin",
    description: "Lightweight forward cab windshield perspective down the active tracks",
  },
  {
    id: "birdseye",
    label: "Bird's-eye View",
    shortLabel: "Bird's-eye",
    description: "Elevated diagonal overview revealing full consist curves and bridges",
  },
  {
    id: "free",
    label: "Free Orbit",
    shortLabel: "Free",
    description: "Interactive orbit, zoom, and pan inspection around train and stations",
  },
] as const;

export interface CameraFrameSpec {
  /** Longitudinal offset along lead coach forward axis (+ ahead, - behind). */
  forwardOffset: number;
  /** Lateral offset along route right axis (+ right, - left). */
  lateralOffset: number;
  /** Vertical offset above lead coach base height (track datum). */
  heightOffset: number;
  /** Look-at target forward offset along lead forward axis. */
  targetForwardOffset: number;
  /** Look-at target lateral offset along route right axis. */
  targetLateralOffset: number;
  /** Look-at target vertical offset above lead coach datum. */
  targetHeightOffset: number;
  /** Base desktop vertical FOV in degrees. */
  fov: number;
}

export const TRAVEL_CAMERA_PRESETS: Record<
  Exclude<CameraMode, "auto" | "free">,
  CameraFrameSpec
> = {
  chase: {
    forwardOffset: -20.5,
    lateralOffset: 0.0,
    heightOffset: 7.55,
    targetForwardOffset: 48.0,
    targetLateralOffset: 0,
    targetHeightOffset: 2.0,
    fov: 43,
  },
  front: {
    forwardOffset: 26.5,
    lateralOffset: 7.4,
    heightOffset: 3.9,
    targetForwardOffset: -14.0,
    targetLateralOffset: 0,
    targetHeightOffset: 1.9,
    fov: 39,
  },
  side: {
    forwardOffset: -28.0,
    lateralOffset: 35.0,
    heightOffset: 6.4,
    targetForwardOffset: -30.0,
    targetLateralOffset: 0,
    targetHeightOffset: 2.0,
    fov: 40,
  },
  cabin: {
    // Positioned flush at the upper windshield brow so no nose hull geometry clips the view,
    // while retaining a subtle hint of the aerodynamic nose crown at the bottom of the frame.
    forwardOffset: 8.65,
    lateralOffset: 0,
    heightOffset: 3.18,
    targetForwardOffset: 72.0,
    targetLateralOffset: 0,
    targetHeightOffset: 2.05,
    fov: 46,
  },
  birdseye: {
    forwardOffset: -22.0,
    lateralOffset: 42.0,
    heightOffset: 28.0,
    targetForwardOffset: -32.0,
    targetLateralOffset: 0,
    targetHeightOffset: 1.6,
    fov: 42,
  },
};

export const AUTO_DEPARTURE_REVEAL: CameraFrameSpec = {
  forwardOffset: 20.5,
  lateralOffset: 11.0,
  heightOffset: 5.4,
  targetForwardOffset: -13.0,
  targetLateralOffset: 0,
  targetHeightOffset: 2.35,
  fov: 40,
};

export const SIMPLIFIED_TRACKING_SPEC: CameraFrameSpec = {
  forwardOffset: -22.0,
  lateralOffset: 13.5,
  heightOffset: 8.4,
  targetForwardOffset: 4.0,
  targetLateralOffset: 0,
  targetHeightOffset: 2.2,
  fov: 40,
};

export interface AutoTourSequenceEntry {
  shot: TravelSubShot;
  durationSec: number;
}

export const AUTO_TOUR_SEQUENCE: readonly AutoTourSequenceEntry[] = [
  { shot: "chase", durationSec: 4.8 },
  { shot: "side", durationSec: 4.5 },
  { shot: "birdseye", durationSec: 4.2 },
  { shot: "front", durationSec: 4.0 },
];

export const CAMERA_DAMPING = {
  normalPosRate: 7.4,
  normalTargetRate: 8.8,
  modeTransitionPosRate: 9.5,
  modeTransitionTargetRate: 11.0,
  stationArrivalPosRate: 3.8,
  stationArrivalTargetRate: 4.4,
  cabinPosRate: 24.0,
  cabinTargetRate: 22.0,
  fovRate: 5.5,
  reducedMotionPosRate: 16.0,
  reducedMotionTargetRate: 16.0,
} as const;

export const FREE_ORBIT_LIMITS = {
  minDistance: 8,
  maxDistance: 160,
  maxPolarAngle: Math.PI * 0.486,
  minPolarAngle: 0.12,
  minTargetHeightAboveTrack: 0.45,
} as const;

/**
 * Adjusts vertical FOV smoothly for narrow/portrait viewports so the train and
 * stations retain generous horizontal framing on mobile screens.
 */
export function computeResponsiveFov(baseFov: number, aspect: number): number {
  if (!Number.isFinite(aspect) || aspect <= 0) return baseFov;
  if (aspect >= 1.25) return baseFov;
  const portraitFactor = THREE.MathUtils.clamp((1.25 - aspect) / 0.8, 0, 1);
  return THREE.MathUtils.clamp(baseFov + portraitFactor * 12, baseFov, 58);
}

/**
 * Picks an initial camera world position matching Station 01 so the very first frame
 * renders cleanly without any opening sweep jump.
 */
export function getInitialCameraPosition(aspect = 16 / 9): {
  position: [number, number, number];
  fov: number;
} {
  return {
    position: [10.4, 5.2, 173.5],
    fov: computeResponsiveFov(40, aspect),
  };
}
