/**
 * Centralized Phase 4 environment configuration:
 * terrain bounds, railway corridor clearances, lighting presets, and quality settings.
 */

export const ENVIRONMENT_BOUNDS = {
  minX: -1020,
  maxX: 1320,
  minZ: -1020,
  maxZ: 780,
  chunkCols: 10,
  chunkRows: 8,
  chunkSegments: 24,
} as const;

export const CORRIDOR_CLEARANCE = {
  /** Half-width around ground-level track where terrain stays flat below ballast */
  trackHalfWidth: 7.5,
  /** Outer transition radius blending track grade back into natural terrain */
  trackBlendRadius: 20.0,
  /** Minimum clearance from centerline for trees, buildings, and poles */
  vegetationMinOffset: 8.5,
  buildingMinOffset: 16.5,
  stationReservedRadius: 28.0,
  /** Overhead catenary wire heights above local rail datum */
  contactWireHeight: 5.15,
  messengerWireHeight: 5.85,
  oheMastLateralOffset: 2.55,
  oheMastSpacing: 36,
} as const;

export const DAYTIME_ATMOSPHERE = {
  skyTopColor: "#4686d6",
  skyMidColor: "#8ec3f2",
  skyHorizonColor: "#e6eef6",
  sunGlowColor: "#fff1d0",
  fogColor: "#cfe0ef",
  fogNear: 260,
  fogFar: 980,
  ambientIntensity: 0.55,
  hemiSkyColor: "#d9ecff",
  hemiGroundColor: "#5e6a4a",
  hemiIntensity: 0.72,
  sunPosition: [420, 290, 480] as [number, number, number],
  sunColor: "#fff5e0",
  sunIntensity: 2.15,
  fillColor: "#b8d6f5",
  fillIntensity: 0.45,
} as const;

export const WATER_LEVEL_Y = -0.45;
export const BRIDGE_RIVER_CENTER_DIST = 455;
export const BRIDGE_SPAN_HALF_LENGTH = 95;

/** Deterministic seeded PRNG (Mulberry32) for consistent world generation across sessions. */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
