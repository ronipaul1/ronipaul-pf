import { ACTIVE_STATION_CONFIGS, type PortfolioSectionId } from "../stations/stationConfig";

export interface StationStopDefinition {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  platformNumber: string;
  /** Route arc-length (meters) where the Front Driving Coach origin stops */
  stopDistance: number;
  /** Platform side relative to forward travel (+1 = +right, -1 = -right) */
  platformSide: 1 | -1;
  platformLength: number;
  previousStationId: string | null;
  nextStationId: string | null;
  previousStationName: string | null;
  nextStationName: string | null;
  portfolioSectionId: PortfolioSectionId;
}

/**
 * Authoritative ordered active loop stations derived directly from `ACTIVE_STATION_CONFIGS`.
 */
export const PORTFOLIO_STATIONS: StationStopDefinition[] = ACTIVE_STATION_CONFIGS.map((cfg) => ({
  id: cfg.id,
  code: cfg.code,
  name: cfg.stationName,
  subtitle: cfg.secondaryName,
  platformNumber: cfg.platformNumber,
  stopDistance: cfg.stopDistance,
  platformSide: cfg.platformSide,
  platformLength: cfg.platformLength,
  previousStationId: cfg.previousStationId,
  nextStationId: cfg.nextStationId,
  previousStationName: cfg.previousStationName,
  nextStationName: cfg.nextStationName,
  portfolioSectionId: cfg.portfolioSectionId,
}));

export const SIMULATION_DEFAULTS = {
  /** Base cruise speed in m/s for standard ~590m station legs (~10.9 s travel) */
  maxSpeed: 82,
  /** Upper distance-scaling cap when a leg spans an expanded gap (e.g. skipped disabled station) */
  maxAdaptiveScale: 1.9,
  /** Smooth acceleration rate in m/s^2 */
  acceleration: 24,
  /** Smooth service braking deceleration in m/s^2 */
  deceleration: 20,
  /** Distance threshold before station to enter Approaching Station state */
  approachBufferMeters: 155,
  /** Distance threshold before station to enter Arriving creep state */
  arrivingMeters: 32,
  /** Stopping precision tolerance in meters */
  stopSnapTolerance: 0.05,
} as const;

export const RETURN_JOURNEY_SPEED_CONFIG = {
  /** Elevated cruise speed in m/s for Connect Terminal -> Home Junction return (~7.4 s travel) */
  maxSpeed: 148,
  /** Responsive acceleration rate in m/s^2 for the return segment */
  acceleration: 58,
  /** Smooth high-speed service braking deceleration in m/s^2 */
  deceleration: 46,
} as const;

export interface LegMotionProfile {
  maxSpeed: number;
  acceleration: number;
  deceleration: number;
  isReturnLeg: boolean;
}

/**
 * Resolves separately configurable kinematics for regular station legs (~8-12s)
 * vs. the faster Connect Terminal -> Home Junction return loop (~5-8s).
 */
export function resolveLegMotionProfile(
  originStationId: string,
  destinationStationId: string,
  legDistanceMeters: number
): LegMotionProfile {
  const isReturnLeg =
    originStationId === "connect-terminal" && destinationStationId === "home-junction";

  if (isReturnLeg) {
    return {
      maxSpeed: RETURN_JOURNEY_SPEED_CONFIG.maxSpeed,
      acceleration: RETURN_JOURNEY_SPEED_CONFIG.acceleration,
      deceleration: RETURN_JOURNEY_SPEED_CONFIG.deceleration,
      isReturnLeg: true,
    };
  }

  const { maxSpeed, maxAdaptiveScale, acceleration, deceleration } = SIMULATION_DEFAULTS;
  const distanceScale =
    legDistanceMeters > 720 ? Math.min(maxAdaptiveScale, legDistanceMeters / 630) : 1;

  return {
    maxSpeed: maxSpeed * distanceScale,
    acceleration: acceleration * distanceScale,
    deceleration: deceleration * distanceScale,
    isReturnLeg: false,
  };
}
