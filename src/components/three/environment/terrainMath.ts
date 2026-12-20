import * as THREE from "three";
import { getRailwayRoute, type RailwayRouteData } from "../route/railwayRoute";
import {
  CORRIDOR_CLEARANCE,
  WATER_LEVEL_Y,
} from "../config/environmentConfig";
import { RESERVED_STATION_CLEAR_ZONES } from "../config/zoneDefinitions";

export interface TrackQueryResult {
  distSq: number;
  distanceAlongRoute: number;
  trackY: number;
  signedLateral: number; // + on +right side, - on -right side
}

interface TrackSamplePoint {
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
  dist: number;
}

const RIVER_CONTROL_POINTS: Array<[number, number]> = [
  [-90, 560],
  [25, 495],
  [115, 430],
  [185, 360],
  [245, 260],
  [310, 155],
  [390, 50],
];

const SPATIAL_CELL_SIZE = 90;

let cachedTrackSamples: TrackSamplePoint[] | null = null;
let cachedTrackGrid: Map<string, number[]> | null = null;
let cachedRiverCurve: THREE.CatmullRomCurve3 | null = null;
let cachedRiverSamples: Array<{ x: number; z: number }> | null = null;

function buildTrackGrid(samples: TrackSamplePoint[]): Map<string, number[]> {
  const grid = new Map<string, number[]>();
  for (let i = 0; i < samples.length; i++) {
    const cx = Math.floor(samples[i].x / SPATIAL_CELL_SIZE);
    const cz = Math.floor(samples[i].z / SPATIAL_CELL_SIZE);
    const key = `${cx},${cz}`;
    const bucket = grid.get(key);
    if (bucket) bucket.push(i);
    else grid.set(key, [i]);
  }
  return grid;
}

function getTrackSamples(route: RailwayRouteData): TrackSamplePoint[] {
  if (cachedTrackSamples) return cachedTrackSamples;
  const samples: TrackSamplePoint[] = [];
  const count = 1100;
  for (let i = 0; i <= count; i++) {
    const d = (i / count) * route.totalLength;
    const s = route.getSampleAtDistance(d);
    samples.push({
      x: s.position.x,
      y: s.position.y,
      z: s.position.z,
      rx: s.right.x,
      rz: s.right.z,
      dist: d,
    });
  }
  cachedTrackSamples = samples;
  cachedTrackGrid = buildTrackGrid(samples);
  return samples;
}

export function getRiverCurve(): THREE.CatmullRomCurve3 {
  if (cachedRiverCurve) return cachedRiverCurve;
  const pts = RIVER_CONTROL_POINTS.map(([x, z]) => new THREE.Vector3(x, WATER_LEVEL_Y, z));
  cachedRiverCurve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
  return cachedRiverCurve;
}

function getRiverSamples(): Array<{ x: number; z: number }> {
  if (cachedRiverSamples) return cachedRiverSamples;
  const curve = getRiverCurve();
  const arr: Array<{ x: number; z: number }> = [];
  const count = 80;
  for (let i = 0; i <= count; i++) {
    const p = curve.getPointAt(i / count);
    arr.push({ x: p.x, z: p.z });
  }
  cachedRiverSamples = arr;
  return arr;
}

export function queryNearestTrack(x: number, z: number, route = getRailwayRoute()): TrackQueryResult {
  const samples = getTrackSamples(route);
  const grid = cachedTrackGrid;
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (grid) {
    const cx = Math.floor(x / SPATIAL_CELL_SIZE);
    const cz = Math.floor(z / SPATIAL_CELL_SIZE);
    for (let dxCell = -1; dxCell <= 1; dxCell++) {
      for (let dzCell = -1; dzCell <= 1; dzCell++) {
        const bucket = grid.get(`${cx + dxCell},${cz + dzCell}`);
        if (!bucket) continue;
        for (let b = 0; b < bucket.length; b++) {
          const idx = bucket[b];
          const dx = x - samples[idx].x;
          const dz = z - samples[idx].z;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestDistSq) {
            bestDistSq = d2;
            bestIdx = idx;
          }
        }
      }
    }
  }

  // Far-field fallback (>90m from track): coarse stride + local refinement
  if (bestDistSq === Infinity) {
    const stride = 20;
    for (let i = 0; i < samples.length; i += stride) {
      const dx = x - samples[i].x;
      const dz = z - samples[i].z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    const lo = Math.max(0, bestIdx - stride);
    const hi = Math.min(samples.length - 1, bestIdx + stride);
    for (let i = lo; i <= hi; i++) {
      const dx = x - samples[i].x;
      const dz = z - samples[i].z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
  }

  const s = samples[bestIdx];
  const signedLateral = (x - s.x) * s.rx + (z - s.z) * s.rz;
  return {
    distSq: bestDistSq,
    distanceAlongRoute: s.dist,
    trackY: s.y,
    signedLateral,
  };
}

export function queryDistanceToRiver(x: number, z: number): number {
  const samples = getRiverSamples();
  let bestSq = Infinity;
  for (let i = 0; i < samples.length; i++) {
    const dx = x - samples[i].x;
    const dz = z - samples[i].z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestSq) bestSq = d2;
  }
  return Math.sqrt(bestSq);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function pseudoNoise(x: number, z: number): number {
  return (
    Math.sin(x * 0.017 + z * 0.013) * 0.5 +
    Math.cos(x * 0.031 - z * 0.023) * 0.3 +
    Math.sin(x * 0.067 + z * 0.059) * 0.2
  );
}

/**
 * Evaluates continuous terrain elevation at (x, z), ensuring:
 * - Natural Bengal plains, river valley carving, rolling scenic hills on far backdrop,
 *   and level Urban/Tech surfaces.
 * - Strict clearance beneath railway ballast, viaducts, and reserved stations.
 */
export function sampleTerrainHeight(x: number, z: number): number {
  const track = queryNearestTrack(x, z);
  const trackDist = Math.sqrt(track.distSq);
  const d = track.distanceAlongRoute;

  // Base elevation by environmental zone
  let h = 0;

  // Gentle rural micro-undulation
  const ruralWave = (pseudoNoise(x, z) * 0.35 + 0.15) * (1 - smoothstep(420, 920, d));
  h += ruralWave;

  // Zone C rolling hills & distant mountain backdrop (primarily on -right / far northern side z > 520)
  const hillZoneWeight = smoothstep(460, 620, d) * (1 - smoothstep(880, 1080, d));
  const farBackdropMask = smoothstep(32, 115, -track.signedLateral) + smoothstep(535, 650, z);
  const hillHeight =
    (12 + 16 * (0.5 + 0.5 * pseudoNoise(x * 0.55, z * 0.55))) *
    Math.min(1.4, farBackdropMask) *
    (hillZoneWeight + 0.45 * smoothstep(520, 720, z));
  h += Math.max(0, hillHeight);

  // Outer perimeter distant mountain ring so horizon looks rich from every angle
  const outerNorth = smoothstep(610, 760, z) * (18 + 14 * (0.5 + 0.5 * Math.sin(x * 0.015)));
  const outerWest = smoothstep(-880, -995, x) * (10 + 10 * (0.5 + 0.5 * Math.cos(z * 0.018)));
  const outerFarNorth = smoothstep(-865, -985, z) * (12 + 10 * (0.5 + 0.5 * Math.sin(x * 0.014)));
  h += outerNorth + outerWest + outerFarNorth;

  // Flatten Urban & Tech district corridor cleanly (not across return loop countryside)
  const urbanMask =
    smoothstep(880, 1020, d) *
    (1 - smoothstep(4980, 5150, d)) *
    (1 - smoothstep(75, 190, trackDist));
  h = THREE.MathUtils.lerp(h, -0.06, urbanMask);

  // Carve winding river channel (width ~30m, smooth embankments out to 46m)
  const riverDist = queryDistanceToRiver(x, z);
  if (riverDist < 46) {
    const channelT = 1 - smoothstep(14, 46, riverDist);
    const bedDepth = -2.2 + 0.35 * pseudoNoise(x * 2, z * 2);
    h = THREE.MathUtils.lerp(h, bedDepth, channelT);
  }

  // Smooth level basin around the Bengal village pond (-32, 145)
  const pondDist = Math.hypot(x - -32, z - 145);
  if (pondDist < 16) {
    const pondBlend = 1 - smoothstep(10, 16, pondDist);
    h = THREE.MathUtils.lerp(h, 0.02, pondBlend);
  }

  // Enforce strict railway corridor clearance so terrain never clips ballast or viaduct
  if (trackDist < CORRIDOR_CLEARANCE.trackBlendRadius) {
    const targetGrade = track.trackY > 0.35 ? Math.min(h, track.trackY - 1.5) : track.trackY - 0.14;
    const blend =
      1 -
      smoothstep(
        CORRIDOR_CLEARANCE.trackHalfWidth,
        CORRIDOR_CLEARANCE.trackBlendRadius,
        trackDist
      );
    h = THREE.MathUtils.lerp(h, targetGrade, blend);
  }

  return h;
}

/**
 * Checks whether a world (x, z) point is safe for placing buildings or vegetation
 * (clear of tracks, river channel, and reserved station platform footprints).
 */
export function isPlacementSafe(
  x: number,
  z: number,
  minTrackOffset: number,
  allowElevatedSide = false
): boolean {
  const track = queryNearestTrack(x, z);
  const trackDist = Math.sqrt(track.distSq);
  if (trackDist < minTrackOffset) return false;
  if (!allowElevatedSide && track.trackY > 0.5 && trackDist < minTrackOffset + 4) return false;

  // Avoid blocking TrackingCamera lane on +right side close to track
  if (track.signedLateral > 0 && track.signedLateral < 22 && trackDist < 22) {
    return false;
  }

  // Keep reserved station footprints & campus/park plazas unobstructed
  for (const zone of RESERVED_STATION_CLEAR_ZONES) {
    if (Math.abs(track.distanceAlongRoute - zone.distance) < zone.radius) {
      if (trackDist < 26) return false;
      const onStationSide = track.signedLateral * zone.platformSide > 0;
      if (minTrackOffset >= 15 && onStationSide && Math.abs(track.signedLateral) < zone.sideClearance) {
        return false;
      }
    }
  }

  // Keep out of river channel & banks
  if (queryDistanceToRiver(x, z) < 28) return false;

  return true;
}

/**
 * Generates the parallel Urban & Technology District two-lane avenue curve
 * along the descending left curve and straight terminus corridor.
 */
export function getUrbanAvenueCurve(route: RailwayRouteData): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  for (let d = 875; d <= Math.min(route.totalLength - 40, 1430); d += 45) {
    const s = route.getSampleAtDistance(d);
    const rx = s.position.x - s.right.x * 28;
    const rz = s.position.z - s.right.z * 28;
    const ry = Math.max(-0.04, sampleTerrainHeight(rx, rz)) + 0.04;
    pts.push(new THREE.Vector3(rx, ry, rz));
  }
  return new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
}
