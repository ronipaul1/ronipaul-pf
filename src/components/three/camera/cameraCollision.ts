import * as THREE from "three";
import { CORRIDOR_CLEARANCE } from "../config/environmentConfig";
import { queryNearestTrack, sampleTerrainHeight } from "../environment/terrainMath";
import type { RailwayRouteData } from "../route/railwayRoute";
import { getCenteredPlatformDistance } from "../route/routeUtilities";
import { PORTFOLIO_STATIONS } from "../route/stationDefinitions";
import { STATION_CONFIG_BY_ID } from "../stations/stationConfig";
import { BODY_TOP_Y, COACH_GAP, COACH_HALF_WIDTH, PASSENGER_COACH_LENGTH } from "../train/trainConstants";

const _toCam = new THREE.Vector3();
const _right = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _probe = new THREE.Vector3();

export interface ClearanceContext {
  route: RailwayRouteData;
  coachCount: number;
  leadPosition: THREE.Vector3;
  leadForward: THREE.Vector3;
  routeDistance: number;
  /** Skip hull & tight corridor repulsion when in lightweight Driver's Cabin perspective. */
  isCabinView?: boolean;
}

/**
 * Evaluates terrain elevation and nearest station footprint on both lateral sides of
 * the train and returns +1 (right) or -1 (left) for the clearest scenic sightline.
 */
export function chooseOpenSideSign(
  leadPos: THREE.Vector3,
  leadForward: THREE.Vector3,
  routeDistance: number,
  sampleDistance = 26
): 1 | -1 {
  _right.crossVectors(_worldUp, leadForward);
  if (_right.lengthSq() < 0.0001) {
    _right.set(1, 0, 0);
  } else {
    _right.normalize();
  }

  // Prefer the opposite side from an encroaching station canopy so side tracking sees the full train
  for (const st of PORTFOLIO_STATIONS) {
    if (Math.abs(routeDistance - st.stopDistance) < 115) {
      const arch = STATION_CONFIG_BY_ID[st.id];
      return (arch.platformSide === 1 ? -1 : 1) as 1 | -1;
    }
  }

  const probePos = _probe.copy(leadPos).addScaledVector(_right, sampleDistance);
  const terrainRight = sampleTerrainHeight(probePos.x, probePos.z);

  const probeNeg = _probe.copy(leadPos).addScaledVector(_right, -sampleDistance);
  const terrainLeft = sampleTerrainHeight(probeNeg.x, probeNeg.z);

  // Higher terrain hill right at camera altitude hurts open vista sightlines
  const rightScore = terrainRight - leadPos.y;
  const leftScore = terrainLeft - leadPos.y;

  // Keep +1 (right) as calm default when both sides are similarly flat
  if (leftScore + 1.8 < rightScore) {
    return -1;
  }
  return 1;
}

/**
 * Lightweight analytical + terrain-height camera clearance guard:
 * - Prevents camera from clipping below terrain or railway viaduct deck
 * - Pushes Free Orbit / Side views out of train body hull & OHE poles
 * - Avoids clipping inside station canopy roofs when swinging past stations
 */
export function enforceCameraClearance(
  camPos: THREE.Vector3,
  ctx: ClearanceContext
): void {
  const { route, leadPosition, leadForward, coachCount, routeDistance, isCabinView } = ctx;

  if (isCabinView) {
    return;
  }

  // 1. Terrain floor clearance
  const groundY = sampleTerrainHeight(camPos.x, camPos.z);
  const minGroundClearY = groundY + 1.35;
  if (camPos.y < minGroundClearY) {
    camPos.y = minGroundClearY;
  }

  // 2. Nearest railway track datum clearance (prevents clipping under elevated bridges)
  const nearest = queryNearestTrack(camPos.x, camPos.z);
  const trackDist = Math.sqrt(nearest.distSq);
  const minTrackY = nearest.trackY + 1.05;
  if (trackDist < 11 && camPos.y < minTrackY) {
    camPos.y = minTrackY;
  }

  // Avoid hovering directly inside an OHE mast line when close to track edge
  if (
    Math.abs(Math.abs(nearest.signedLateral) - CORRIDOR_CLEARANCE.oheMastLateralOffset) < 0.7 &&
    camPos.y > nearest.trackY + 1.0 &&
    camPos.y < nearest.trackY + CORRIDOR_CLEARANCE.messengerWireHeight + 0.55
  ) {
    const pushDir = nearest.signedLateral >= 0 ? 1 : -1;
    _right.crossVectors(_worldUp, leadForward).normalize();
    camPos.addScaledVector(_right, pushDir * 0.85);
  }

  // 3. Dynamic multi-coach consist envelope guard (prevents Free Orbit clipping into train body)
  _toCam.copy(camPos).sub(leadPosition);
  const alongTrain = _toCam.dot(leadForward);
  const consistRearLimit =
    -((coachCount - 1) * (PASSENGER_COACH_LENGTH + COACH_GAP) + PASSENGER_COACH_LENGTH * 0.5 + 1.2);
  if (alongTrain <= 14.6 && alongTrain >= consistRearLimit) {
    _right.crossVectors(_worldUp, leadForward).normalize();
    const lateral = _toCam.dot(_right);
    const minHullLat = COACH_HALF_WIDTH + 0.95;
    if (Math.abs(lateral) < minHullLat && camPos.y < leadPosition.y + BODY_TOP_Y + 0.95) {
      const sign = lateral >= 0 ? 1 : -1;
      const push = minHullLat - Math.abs(lateral);
      camPos.addScaledVector(_right, sign * push);
    }
  }

  // 4. Station canopy roof clearance (prevents camera inside canopy trusses while sweeping past)
  for (const st of PORTFOLIO_STATIONS) {
    const rawDelta = Math.abs(routeDistance - st.stopDistance);
    const loopDelta = Math.min(rawDelta, Math.max(0, route.totalLength - rawDelta));
    if (loopDelta > 130) continue;
    const arch = STATION_CONFIG_BY_ID[st.id];
    const platCenterDist = getCenteredPlatformDistance(st.stopDistance, coachCount);
    const relAlong = nearest.distanceAlongRoute - (platCenterDist + arch.canopyOffsetZ);
    const halfCanopy = arch.canopyLength * 0.5 + 1.5;

    if (Math.abs(relAlong) <= halfCanopy) {
      const signedOnPlatSide = nearest.signedLateral * arch.platformSide;
      const stationBaseY = nearest.trackY;
      // Canopy overhangs track (-1.2m) to outer platform edge (~+10.8m) between Y = 4.6..8.9
      if (
        signedOnPlatSide > -1.4 &&
        signedOnPlatSide < 11.2 &&
        camPos.y > stationBaseY + 4.4 &&
        camPos.y < stationBaseY + 9.2
      ) {
        camPos.y = stationBaseY + 9.4;
      }
    }
  }
}

/**
 * Computes an unobstructed side-tracking lateral distance in tight cuttings/stations.
 */
export function resolveDynamicSideOffset(
  baseSideOffset: number,
  sideSign: 1 | -1,
  routeDistance: number
): number {
  for (const st of PORTFOLIO_STATIONS) {
    if (Math.abs(routeDistance - st.stopDistance) < 95) {
      const arch = STATION_CONFIG_BY_ID[st.id];
      // If looking from station platform side, move slightly past platform canopy overhang
      if (sideSign === arch.platformSide) {
        return Math.max(baseSideOffset, 30);
      }
      return Math.min(baseSideOffset, 22);
    }
  }
  return baseSideOffset;
}
