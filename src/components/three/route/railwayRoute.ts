import * as THREE from "three";

export interface RouteSample {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  up: THREE.Vector3;
  right: THREE.Vector3;
}

export interface RailwayRouteData {
  curve: THREE.CatmullRomCurve3;
  totalLength: number;
  getUAtDistance: (distance: number) => number;
  getPointAtDistance: (distance: number, target?: THREE.Vector3) => THREE.Vector3;
  getTangentAtDistance: (distance: number, target?: THREE.Vector3) => THREE.Vector3;
  getSampleAtDistance: (distance: number, target?: RouteSample) => RouteSample;
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);

function arcPoints(
  ox: number,
  oz: number,
  radius: number,
  ang0: number,
  ang1: number,
  steps: number
): Array<[number, number, number]> {
  const pts: Array<[number, number, number]> = [];
  for (let i = 1; i <= steps; i++) {
    const a = ang0 + ((ang1 - ang0) * i) / steps;
    pts.push([ox + Math.cos(a) * radius, 0, oz + Math.sin(a) * radius]);
  }
  return pts;
}

const LOOP_XE = 1045;
const LOOP_XW = -775;
const LOOP_ZN = -745;
const R_NE = 185;
const R_NW = 165;
const R_SW = 175;
const R_SE = 195;
const Z_CONNECT = -R_SE - 75; // -270 -> exits at [0, 0, -75] collinear with Home Junction (+Z)

/**
 * Defines a smooth, continuous closed-loop Indian high-speed railway oval (~5.38 km):
 * - 0..1420m preserved identically (Home Junction -> About Central viaduct -> Education Junction)
 * - Counter-clockwise northern oval hosting Stations 04..08 on dead-straight level sections
 * - Short (~670 m) smooth circular return curve from Connect Terminal back into Home Junction (+Z)
 */
const ROUTE_CONTROL_POINTS: Array<[number, number, number]> = [
  // Lead-in + Station 01 (Home Junction) straight segment along +Z (0m .. ~245m)
  [0, 0, 0],
  [0, 0, 60],
  [0, 0, 125],
  [0, 0, 195],
  [0, 0, 245],

  // Broad right curve (curving toward +X) + gentle climb toward viaduct
  [18, 0.3, 305],
  [58, 1.3, 360],
  [116, 2.7, 405],
  [184, 3.8, 435],

  // Straight level elevated viaduct section for Station 02 (About Central, ~470m .. ~640m)
  [255, 4.2, 455],
  [330, 4.2, 475],
  [405, 4.2, 495],
  [465, 4.2, 511],

  // Broad left curve + smooth descent back to ground level
  [530, 3.8, 520],
  [595, 2.6, 512],
  [655, 1.2, 485],
  [705, 0.25, 442],
  [742, 0, 388],

  // Straight level stretch for Station 03 (Education Junction)
  [768, 0, 330],
  [794, 0, 272],
  [820, 0, 214],
  [846, 0, 156],
  [872, 0, 98],

  // Smooth curve out to the Eastern Northbound straight (X = LOOP_XE)
  [904, 0, 26],
  [948, 0, -48],
  [995, 0, -118],
  [1032, 0, -192],
  [LOOP_XE, 0, -265],

  // Station 04 — Experience Terminal straight level section (X = LOOP_XE, heading -Z)
  [LOOP_XE, 0, -340],
  [LOOP_XE, 0, -415],
  [LOOP_XE, 0, -490],
  [LOOP_XE, 0, -560],

  // Broad NE 90° curve -> Northern Westbound straight (Z = LOOP_ZN)
  ...arcPoints(LOOP_XE - R_NE, LOOP_ZN + R_NE, R_NE, 0, -Math.PI / 2, 7),

  // Northern Westbound straight level section (Stations 05 Tech Park, 06 Innovation, 07 GetMe)
  [770, 0, LOOP_ZN],
  [655, 0, LOOP_ZN],
  [540, 0, LOOP_ZN],
  [425, 0, LOOP_ZN],
  [310, 0, LOOP_ZN],
  [195, 0, LOOP_ZN],
  [80, 0, LOOP_ZN],
  [-35, 0, LOOP_ZN],
  [-150, 0, LOOP_ZN],
  [-265, 0, LOOP_ZN],
  [-380, 0, LOOP_ZN],
  [-495, 0, LOOP_ZN],
  [-610, 0, LOOP_ZN],

  // Broad NW 90° curve -> Western Southbound straight (X = LOOP_XW)
  ...arcPoints(LOOP_XW + R_NW, LOOP_ZN + R_NW, R_NW, -Math.PI / 2, -Math.PI, 7),

  // Station 08 (AI Innovation Hub) straight level section (X = LOOP_XW, heading +Z)
  [LOOP_XW, 0, -515],
  [LOOP_XW, 0, Z_CONNECT - R_SW],

  // Broad SW 90° curve -> Southern Eastbound Connect Terminal straight (Z = Z_CONNECT)
  ...arcPoints(LOOP_XW + R_SW, Z_CONNECT - R_SW, R_SW, -Math.PI, -Math.PI * 1.5, 6),

  // Station 09 — Connect Terminal straight level section (Z = Z_CONNECT, heading +X)
  [-510, 0, Z_CONNECT],
  [-430, 0, Z_CONNECT],
  [-350, 0, Z_CONNECT],
  [-270, 0, Z_CONNECT],
  [-R_SE, 0, Z_CONNECT],

  // Short smooth 90° return curve connecting seamlessly into Home Junction (+Z at [0, 0, 0])
  ...arcPoints(-R_SE, -75, R_SE, -Math.PI / 2, 0, 6),

  // Collinear straight lead-in back to origin
  [0, 0, -38],
];

let cachedRoute: RailwayRouteData | null = null;

/**
 * Returns the cached closed-loop spline route with high-resolution arc-length parameterization.
 */
export function getRailwayRoute(): RailwayRouteData {
  if (cachedRoute) return cachedRoute;

  const vectors = ROUTE_CONTROL_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vectors, true, "centripetal", 0.5);
  curve.arcLengthDivisions = 4000;
  const totalLength = curve.getLength();

  const getUAtDistance = (distance: number): number => {
    const wrapped = ((distance % totalLength) + totalLength) % totalLength;
    return curve.getUtoTmapping(wrapped / totalLength, wrapped);
  };

  const getPointAtDistance = (distance: number, target = new THREE.Vector3()): THREE.Vector3 => {
    const u = getUAtDistance(distance);
    return curve.getPoint(u, target);
  };

  const getTangentAtDistance = (distance: number, target = new THREE.Vector3()): THREE.Vector3 => {
    const u = getUAtDistance(distance);
    return curve.getTangent(u, target).normalize();
  };

  const getSampleAtDistance = (distance: number, target?: RouteSample): RouteSample => {
    const out: RouteSample = target ?? {
      position: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      up: new THREE.Vector3(),
      right: new THREE.Vector3(),
    };

    const u = getUAtDistance(distance);
    curve.getPoint(u, out.position);
    curve.getTangent(u, out.tangent).normalize();

    // Stable horizontal right vector (worldUp x forward) so coaches never twist/roll
    out.right.crossVectors(WORLD_UP, out.tangent).normalize();
    if (out.right.lengthSq() < 0.0001) {
      out.right.set(1, 0, 0);
    }
    // Orthogonal up vector aligned with elevation pitch
    out.up.crossVectors(out.tangent, out.right).normalize();
    return out;
  };

  cachedRoute = {
    curve,
    totalLength,
    getUAtDistance,
    getPointAtDistance,
    getTangentAtDistance,
    getSampleAtDistance,
  };

  return cachedRoute;
}
