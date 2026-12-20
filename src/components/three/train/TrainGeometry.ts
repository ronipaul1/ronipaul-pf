import * as THREE from "three";
import {
  BODY_BOTTOM_Y,
  BODY_TOP_Y,
  COACH_HALF_WIDTH,
  DRIVING_BODY_REAR_Z,
  DRIVING_NOSE_START_Z,
  DRIVING_NOSE_TIP_Z,
  GANGWAY_HEIGHT,
  GANGWAY_WIDTH,
  PASSENGER_COACH_LENGTH,
} from "./trainConstants";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function cubicBezier1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

/**
 * Evaluates a normalized half cross-section (nx in [0, 1], ny in [0, 1])
 * as a function of sHalf in [0, 1], where:
 * - sHalf = 0.00 -> top center (0, 1)
 * - sHalf ~ 0.45 -> upper side wall (window top)
 * - sHalf ~ 0.62 -> beltline (below windows)
 * - sHalf ~ 0.89 -> lower skirt corner
 * - sHalf = 1.00 -> bottom center (0, 0)
 */
function sampleBaseProfile(sHalf: number): { nx: number; ny: number } {
  const s = clamp01(sHalf);

  if (s <= 0.34) {
    // Roof crown -> rounded shoulder
    const t = s / 0.34;
    const nx = cubicBezier1D(0.0, 0.38, 0.78, 0.94, t);
    const ny = cubicBezier1D(1.0, 1.0, 0.93, 0.75, t);
    return { nx, ny };
  }
  if (s <= 0.68) {
    // Tumblehome upper wall -> widest mid-body beltline
    const t = (s - 0.34) / 0.34;
    const nx = cubicBezier1D(0.94, 0.975, 1.0, 1.0, t);
    const ny = cubicBezier1D(0.75, 0.60, 0.43, 0.30, t);
    return { nx, ny };
  }
  if (s <= 0.89) {
    // Lower aerodynamic skirt tuck
    const t = (s - 0.68) / 0.21;
    const nx = cubicBezier1D(1.0, 0.985, 0.91, 0.83, t);
    const ny = cubicBezier1D(0.30, 0.17, 0.05, 0.02, t);
    return { nx, ny };
  }
  // Flat/slightly crowned underbelly to center
  const t = (s - 0.89) / 0.11;
  const nx = cubicBezier1D(0.83, 0.56, 0.28, 0.0, t);
  const ny = cubicBezier1D(0.02, 0.005, 0.0, 0.0, t);
  return { nx, ny };
}

export interface CrossSectionEnvelope {
  halfW: number;
  bottomY: number;
  topY: number;
  cabRidge: number;
  cheekPinch: number;
  noseRoundness: number;
}

/**
 * Computes longitudinal envelope dimensions at any z along the Driving Coach.
 * Produces an E5/N700S-inspired aerodynamic duckbill nose with sculpted cheeks.
 */
export function evaluateDrivingEnvelope(z: number): CrossSectionEnvelope {
  if (z <= DRIVING_NOSE_START_Z) {
    return {
      halfW: COACH_HALF_WIDTH,
      bottomY: BODY_BOTTOM_Y,
      topY: BODY_TOP_Y,
      cabRidge: 0,
      cheekPinch: 0,
      noseRoundness: 0,
    };
  }

  const u = clamp01((z - DRIVING_NOSE_START_Z) / (DRIVING_NOSE_TIP_Z - DRIVING_NOSE_START_Z));

  // Width taper: fuller, muscular N700S/Vande Bharat convex bullet profile -> smooth rounded nose
  let halfW: number;
  if (u < 0.84) {
    const t = u / 0.84;
    halfW = COACH_HALF_WIDTH * cubicBezier1D(1.0, 0.99, 0.84, 0.56, t);
  } else {
    const t = (u - 0.84) / 0.16;
    const capWidth = COACH_HALF_WIDTH * 0.56;
    halfW = capWidth * Math.sqrt(Math.max(0, 1 - t * t));
  }

  // Roofline / nose slope: continuous convex aerodynamic arc (no concave ski-jump pinch!)
  let topY: number;
  if (u < 0.24) {
    const t = u / 0.24;
    topY = cubicBezier1D(BODY_TOP_Y, 3.82, 3.74, 3.55, t);
  } else if (u < 0.62) {
    // Sweeping panoramic windshield & upper hood
    const t = (u - 0.24) / 0.38;
    topY = cubicBezier1D(3.55, 3.22, 2.66, 2.22, t);
  } else if (u < 0.88) {
    // Full convex lower nose hood leading smoothly to rounded tip
    const t = (u - 0.62) / 0.26;
    topY = cubicBezier1D(2.22, 2.02, 1.82, 1.62, t);
  } else {
    // Smooth hemispherical nose tip closure
    const t = (u - 0.88) / 0.12;
    const tipCenterY = 1.28;
    const h = 1.62 - tipCenterY;
    topY = tipCenterY + h * Math.sqrt(Math.max(0, 1 - t * t));
  }

  // Underbelly chin sweep up toward rounded nose tip
  let bottomY = BODY_BOTTOM_Y;
  if (u > 0.58 && u < 0.88) {
    const t = (u - 0.58) / 0.30;
    bottomY = BODY_BOTTOM_Y + 0.18 * (t * t);
  } else if (u >= 0.88) {
    const t = (u - 0.88) / 0.12;
    const tipCenterY = 1.28;
    const startY = BODY_BOTTOM_Y + 0.18;
    const h = tipCenterY - startY;
    bottomY = tipCenterY - h * Math.sqrt(Math.max(0, 1 - t * t));
  }

  // Restrained, smooth cab ridge & cheek contour (subtle so hull stays glassy and convex)
  const cabRidge =
    0.09 * Math.sin(Math.PI * smoothstep(0.16, 0.70, u)) * (1 - smoothstep(0.66, 0.88, u));
  const cheekPinch =
    0.055 * Math.sin(Math.PI * smoothstep(0.24, 0.82, u)) * (1 - smoothstep(0.72, 0.90, u));
  const noseRoundness = smoothstep(0.45, 0.94, u);

  return { halfW, bottomY, topY, cabRidge, cheekPinch, noseRoundness };
}

/**
 * Evaluates a 3D surface point on the Driving Coach hull.
 * @param z Longitudinal coordinate in [DRIVING_BODY_REAR_Z, DRIVING_NOSE_TIP_Z]
 * @param sFull Closed ring parameter in [0, 1]:
 *   0.0 = bottom-left center, 0.5 = top center, 1.0 = bottom-right center.
 */
export function evaluateDrivingSurfacePoint(z: number, sFull: number): THREE.Vector3 {
  const env = evaluateDrivingEnvelope(z);
  const side = sFull <= 0.5 ? -1 : 1;
  // sHalf = 0 at top center (sFull = 0.5), 1 at bottom center (sFull = 0 or 1)
  const sHalf = Math.abs(sFull - 0.5) * 2;
  const base = sampleBaseProfile(sHalf);

  // Blend toward rounder cross-section near the nose tip
  const theta = sHalf * Math.PI;
  const roundNx = Math.sin(theta);
  const roundNy = 0.5 + 0.5 * Math.cos(theta);

  let nx = THREE.MathUtils.lerp(base.nx, roundNx, env.noseRoundness * 0.65);
  let ny = THREE.MathUtils.lerp(base.ny, roundNy, env.noseRoundness * 0.45);

  // Add subtle Shinkansen cab spine & cheek sculpting
  if (env.cabRidge > 0 || env.cheekPinch > 0) {
    const spineWeight = Math.exp(-Math.pow(sHalf / 0.24, 2));
    const cheekDepression = Math.exp(-Math.pow((sHalf - 0.34) / 0.12, 2));
    const shoulderFlare = Math.exp(-Math.pow((sHalf - 0.54) / 0.16, 2));

    ny += env.cabRidge * 0.14 * spineWeight - env.cheekPinch * 0.10 * cheekDepression;
    nx += env.cheekPinch * 0.05 * shoulderFlare;
  }

  const x = side * nx * env.halfW;
  const y = env.bottomY + ny * (env.topY - env.bottomY);
  return new THREE.Vector3(x, y, z);
}

/**
 * Evaluates a 3D surface point on a standard Passenger Coach hull.
 */
export function evaluatePassengerSurfacePoint(z: number, sFull: number): THREE.Vector3 {
  const side = sFull <= 0.5 ? -1 : 1;
  const sHalf = Math.abs(sFull - 0.5) * 2;
  const base = sampleBaseProfile(sHalf);
  const x = side * base.nx * COACH_HALF_WIDTH;
  const y = BODY_BOTTOM_Y + base.ny * (BODY_TOP_Y - BODY_BOTTOM_Y);
  return new THREE.Vector3(x, y, z);
}

/**
 * Builds a closed lofted BufferGeometry from an ordered list of z stations.
 */
function buildLoftedShell(
  zStations: number[],
  ringSegments: number,
  pointEvaluator: (z: number, sFull: number) => THREE.Vector3,
  uMin: number,
  uMax: number,
  capStart: boolean,
  capEnd: boolean
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const cols = ringSegments + 1;

  for (let zi = 0; zi < zStations.length; zi++) {
    const z = zStations[zi];
    const u = (z - uMin) / (uMax - uMin);

    for (let si = 0; si <= ringSegments; si++) {
      const sFull = si / ringSegments;
      const p = pointEvaluator(z, sFull);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, sFull);
    }
  }

  for (let zi = 0; zi < zStations.length - 1; zi++) {
    for (let si = 0; si < ringSegments; si++) {
      const a = zi * cols + si;
      const b = (zi + 1) * cols + si;
      const c = (zi + 1) * cols + (si + 1);
      const d = zi * cols + (si + 1);

      // Outward-facing CCW winding for +Z progression with sFull going (-X bottom -> top -> +X bottom)
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Flat endcaps at gangway / rear ends (separate vertices so cap normals stay crisp)
  const addEndCap = (z: number, reverse: boolean) => {
    const ringPts: THREE.Vector3[] = [];
    const center = new THREE.Vector3(0, 0, z);
    for (let si = 0; si < ringSegments; si++) {
      const p = pointEvaluator(z, si / ringSegments);
      ringPts.push(p);
      center.y += p.y;
    }
    center.y /= ringSegments;

    const baseIndex = positions.length / 3;
    positions.push(center.x, center.y, center.z);
    uvs.push(0.5, 0.5);

    for (const p of ringPts) {
      positions.push(p.x, p.y, p.z);
      uvs.push(0.5, 0.5);
    }

    for (let si = 0; si < ringSegments; si++) {
      const next = (si + 1) % ringSegments;
      if (reverse) {
        indices.push(baseIndex, baseIndex + 1 + si, baseIndex + 1 + next);
      } else {
        indices.push(baseIndex, baseIndex + 1 + next, baseIndex + 1 + si);
      }
    }
  };

  if (capStart) addEndCap(zStations[0], true);
  if (capEnd) addEndCap(zStations[zStations.length - 1], false);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates the full lofted Driving Coach hull geometry (rear gangway end -> aerodynamic tip).
 */
export function createDrivingBodyGeometry(): THREE.BufferGeometry {
  const zStations: number[] = [];

  // Straight passenger cabin section (rear -> nose transition)
  const straightSegs = 12;
  for (let i = 0; i < straightSegs; i++) {
    zStations.push(
      THREE.MathUtils.lerp(DRIVING_BODY_REAR_Z, DRIVING_NOSE_START_Z, i / straightSegs)
    );
  }

  // Smooth aerodynamic nose section (dense near tip for glassy highlights)
  const noseSegs = 34;
  for (let i = 0; i <= noseSegs; i++) {
    const t = i / noseSegs;
    // Slight bunching near t = 1.0 for smooth nose tip cap curvature
    const eased = t < 0.85 ? t : 0.85 + 0.15 * Math.sin(((t - 0.85) / 0.15) * (Math.PI / 2));
    zStations.push(THREE.MathUtils.lerp(DRIVING_NOSE_START_Z, DRIVING_NOSE_TIP_Z, eased));
  }

  // Replace very last station exactly at tip so there's no tiny float drift
  zStations[zStations.length - 1] = DRIVING_NOSE_TIP_Z;

  return buildLoftedShell(
    zStations,
    64,
    evaluateDrivingSurfacePoint,
    DRIVING_BODY_REAR_Z,
    DRIVING_NOSE_TIP_Z,
    true,
    false
  );
}

/**
 * Creates the smooth lofted Passenger Coach hull geometry.
 */
export function createPassengerBodyGeometry(): THREE.BufferGeometry {
  const halfLen = PASSENGER_COACH_LENGTH / 2;
  const zStations: number[] = [];
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    zStations.push(THREE.MathUtils.lerp(-halfLen, halfLen, i / segs));
  }
  return buildLoftedShell(
    zStations,
    56,
    evaluatePassengerSurfacePoint,
    -halfLen,
    halfLen,
    true,
    true
  );
}

export function evaluateDrivingSurfaceWithNormal(
  z: number,
  sFull: number
): { point: THREE.Vector3; normal: THREE.Vector3 } {
  const point = evaluateDrivingSurfacePoint(z, sFull);
  const epsZ = 0.03;
  const epsS = 0.004;
  const pz = evaluateDrivingSurfacePoint(Math.min(DRIVING_NOSE_TIP_Z - 0.04, z + epsZ), sFull);
  const ps = evaluateDrivingSurfacePoint(z, Math.min(1, sFull + epsS));
  const tangentZ = pz.clone().sub(point);
  const tangentS = ps.clone().sub(point);
  const normal = tangentZ.cross(tangentS).normalize();
  if (normal.lengthSq() < 0.01) normal.set(0, 1, 0);
  return { point, normal };
}

/**
 * Creates the curved panoramic wrap-around windshield geometry hugging the nose contour.
 */
export function createWindshieldGeometry(offsetNormal = 0.012): THREE.BufferGeometry {
  const zStart = 5.9;
  const zEnd = 9.75;
  const zSegs = 22;
  const sSegs = 26;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let zi = 0; zi <= zSegs; zi++) {
    const tz = zi / zSegs;
    const z = THREE.MathUtils.lerp(zStart, zEnd, tz);
    // Curved almond-shaped windshield span inside the navy cab mask
    const spanS = 0.152 * Math.sin(Math.pow(tz, 0.85) * Math.PI * 0.92 + 0.14);

    for (let si = 0; si <= sSegs; si++) {
      const ts = si / sSegs;
      const sFull = 0.5 + (ts - 0.5) * 2 * spanS;
      const { point: p, normal } = evaluateDrivingSurfaceWithNormal(z, sFull);

      p.addScaledVector(normal, offsetNormal);
      positions.push(p.x, p.y, p.z);
      uvs.push(ts, 1 - tz);
    }
  }

  const cols = sSegs + 1;
  for (let zi = 0; zi < zSegs; zi++) {
    for (let si = 0; si < sSegs; si++) {
      const a = zi * cols + si;
      const b = (zi + 1) * cols + si;
      const c = (zi + 1) * cols + (si + 1);
      const d = zi * cols + (si + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a curved surface patch along the straight body wall (for branding decals or side windows).
 * Ensures left-to-right readable UVs on BOTH sides (+X and -X) with zero text mirroring!
 */
export function createSideSurfacePatchGeometry(options: {
  zStart: number;
  zEnd: number;
  sHalfStart: number;
  sHalfEnd: number;
  side: 1 | -1;
  normalOffset?: number;
  zSegs?: number;
  sSegs?: number;
  evaluator?: (z: number, sFull: number) => THREE.Vector3;
}): THREE.BufferGeometry {
  const {
    zStart,
    zEnd,
    sHalfStart,
    sHalfEnd,
    side,
    normalOffset = 0.008,
    zSegs = 10,
    sSegs = 10,
    evaluator = evaluatePassengerSurfacePoint,
  } = options;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let zi = 0; zi <= zSegs; zi++) {
    const tz = zi / zSegs;
    const z = THREE.MathUtils.lerp(zStart, zEnd, tz);
    // +X side viewed from outside: +Z is left, -Z is right -> u goes 1 -> 0 as z goes zStart -> zEnd
    // -X side viewed from outside: -Z is left, +Z is right -> u goes 0 -> 1 as z goes zStart -> zEnd
    const u = side === 1 ? 1 - tz : tz;

    for (let si = 0; si <= sSegs; si++) {
      const ts = si / sSegs;
      const sHalf = THREE.MathUtils.lerp(sHalfStart, sHalfEnd, ts);
      const sFull = 0.5 + side * (sHalf * 0.5);
      const p = evaluator(z, sFull);

      // Outward radial normal in XY plane for straight section
      const eps = 0.004;
      const p2 = evaluator(z, sFull + side * eps);
      const dy = p2.y - p.y;
      const dx = p2.x - p.x;
      // Tangent going downward along side -> outward normal is (-dy, dx) * side? Check:
      // For side = +1 going down (dx ~ 0, dy < 0): (-dy, dx) = (+, 0) -> +X! Correct!
      // For side = -1 going down (dx ~ 0, dy < 0): (dy, -dx) = (-, 0) -> -X! Correct!
      const nx = side === 1 ? -dy : dy;
      const ny = side === 1 ? dx : -dx;
      const len = Math.hypot(nx, ny) || 1;

      p.x += (nx / len) * normalOffset;
      p.y += (ny / len) * normalOffset;

      positions.push(p.x, p.y, p.z);
      // v = 1 at top (ts = 0), v = 0 at bottom (ts = 1)
      uvs.push(u, 1 - ts);
    }
  }

  const cols = sSegs + 1;
  for (let zi = 0; zi < zSegs; zi++) {
    for (let si = 0; si < sSegs; si++) {
      const a = zi * cols + si;
      const b = (zi + 1) * cols + si;
      const c = (zi + 1) * cols + (si + 1);
      const d = zi * cols + (si + 1);

      if (side === 1) {
        indices.push(a, b, d);
        indices.push(b, c, d);
      } else {
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a rounded-profile ribbed rubber gangway bellows bridging adjacent coaches.
 */
export function createGangwayGeometry(length: number, ribs = 7): THREE.BufferGeometry {
  const halfW = GANGWAY_WIDTH / 2;
  const minY = BODY_BOTTOM_Y + 0.14;
  const maxY = minY + GANGWAY_HEIGHT;
  const halfLen = length / 2;

  const zSteps = ribs * 2 + 1;
  const ringSegs = 28;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let zi = 0; zi < zSteps; zi++) {
    const tz = zi / (zSteps - 1);
    const z = THREE.MathUtils.lerp(-halfLen, halfLen, tz);
    // Accordion rib wave
    const ribScale = zi % 2 === 1 ? 1.04 : 0.96;

    for (let ri = 0; ri <= ringSegs; ri++) {
      const angle = (ri / ringSegs) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      // Superellipse rounded rectangular cross-section
      const rx = Math.sign(cos) * Math.pow(Math.abs(cos), 0.35) * halfW * ribScale;
      const ryNorm = 0.5 + 0.5 * Math.sign(sin) * Math.pow(Math.abs(sin), 0.35);
      const y = minY + ryNorm * (maxY - minY) * (ribScale * 0.98 + 0.02);
      positions.push(rx, y, z);
    }
  }

  const cols = ringSegs + 1;
  for (let zi = 0; zi < zSteps - 1; zi++) {
    for (let ri = 0; ri < ringSegs; ri++) {
      const a = zi * cols + ri;
      const b = (zi + 1) * cols + ri;
      const c = (zi + 1) * cols + (ri + 1);
      const d = zi * cols + (ri + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}
