import * as THREE from "three";
import {
  COACH_GAP,
  DRIVING_FRONT_BOGIE_Z,
  DRIVING_REAR_BOGIE_Z,
  PASSENGER_BOGIE_Z,
  PASSENGER_COACH_LENGTH,
} from "../train/trainConstants";
import type { RailwayRouteData } from "./railwayRoute";

export interface CoachPlacement {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  forward: THREE.Vector3;
}

const _sampleF = {
  position: new THREE.Vector3(),
  tangent: new THREE.Vector3(),
  up: new THREE.Vector3(),
  right: new THREE.Vector3(),
};
const _sampleR = {
  position: new THREE.Vector3(),
  tangent: new THREE.Vector3(),
  up: new THREE.Vector3(),
  right: new THREE.Vector3(),
};
const _basis = new THREE.Matrix4();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _upVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();

/**
 * Returns the local front and rear bogie Z coordinates for coach `index` of `coachCount`.
 */
export function getCoachBogieOffsets(index: number, coachCount: number): { zFront: number; zRear: number } {
  if (index === 0) {
    return { zFront: DRIVING_FRONT_BOGIE_Z, zRear: DRIVING_REAR_BOGIE_Z };
  }
  if (index === coachCount - 1) {
    // Rear driving coach is rotated PI around Y internally, swapping its bogie Z offsets
    return { zFront: -DRIVING_REAR_BOGIE_Z, zRear: -DRIVING_FRONT_BOGIE_Z };
  }
  return { zFront: PASSENGER_BOGIE_Z, zRear: -PASSENGER_BOGIE_Z };
}

/**
 * Computes exact world position & orientation for an individual coach along the spline
 * using its front and rear bogie positions so all wheels stay centered on the rails.
 */
export function computeCoachPlacement(
  route: RailwayRouteData,
  frontCoachDistance: number,
  coachIndex: number,
  coachCount: number,
  out: CoachPlacement
): CoachPlacement {
  const coachPitch = PASSENGER_COACH_LENGTH + COACH_GAP;
  const coachCenterDistance = frontCoachDistance - coachIndex * coachPitch;
  const { zFront, zRear } = getCoachBogieOffsets(coachIndex, coachCount);

  route.getSampleAtDistance(coachCenterDistance + zFront, _sampleF);
  route.getSampleAtDistance(coachCenterDistance + zRear, _sampleR);

  // Forward (+Z) axis aligned strictly between rear bogie and front bogie
  out.forward.subVectors(_sampleF.position, _sampleR.position).normalize();

  // Origin lies at fraction alpha along chord P_R -> P_F
  const alpha = -zRear / (zFront - zRear);
  out.position.copy(_sampleR.position).lerp(_sampleF.position, alpha);

  // Orthonormal basis: X = right (worldUp x forward), Y = up (forward x right), Z = forward
  _rightVec.crossVectors(_worldUp, out.forward).normalize();
  if (_rightVec.lengthSq() < 0.0001) {
    _rightVec.set(1, 0, 0);
  }
  _upVec.crossVectors(out.forward, _rightVec).normalize();

  _basis.makeBasis(_rightVec, _upVec, out.forward);
  out.quaternion.setFromRotationMatrix(_basis);

  return out;
}

/**
 * Computes the midpoint & orientation for a flexible inter-car gangway bridging
 * coach `leadingIndex` and `leadingIndex + 1`.
 */
export function computeGangwayTransform(
  leadPos: THREE.Vector3,
  leadFwd: THREE.Vector3,
  trailPos: THREE.Vector3,
  trailFwd: THREE.Vector3,
  outPos: THREE.Vector3,
  outQuat: THREE.Quaternion
): void {
  const halfBody = PASSENGER_COACH_LENGTH * 0.5;
  const anchorLeadX = leadPos.x - leadFwd.x * halfBody;
  const anchorLeadY = leadPos.y - leadFwd.y * halfBody;
  const anchorLeadZ = leadPos.z - leadFwd.z * halfBody;

  const anchorTrailX = trailPos.x + trailFwd.x * halfBody;
  const anchorTrailY = trailPos.y + trailFwd.y * halfBody;
  const anchorTrailZ = trailPos.z + trailFwd.z * halfBody;

  outPos.set(
    (anchorLeadX + anchorTrailX) * 0.5,
    (anchorLeadY + anchorTrailY) * 0.5,
    (anchorLeadZ + anchorTrailZ) * 0.5
  );

  _sampleF.tangent
    .set(anchorLeadX - anchorTrailX, anchorLeadY - anchorTrailY, anchorLeadZ - anchorTrailZ)
    .normalize();

  if (_sampleF.tangent.lengthSq() < 0.0001) {
    _sampleF.tangent.copy(leadFwd);
  }

  _rightVec.crossVectors(_worldUp, _sampleF.tangent).normalize();
  _upVec.crossVectors(_sampleF.tangent, _rightVec).normalize();
  _basis.makeBasis(_rightVec, _upVec, _sampleF.tangent);
  outQuat.setFromRotationMatrix(_basis);
}

/**
 * Computes the platform center distance along the route so the entire consist
 * sits centered alongside the platform when stopped at `stopDistance`.
 */
export function getCenteredPlatformDistance(
  stopDistance: number,
  coachCount: number
): number {
  const coachPitch = PASSENGER_COACH_LENGTH + COACH_GAP;
  return stopDistance - ((coachCount - 1) * coachPitch) * 0.5;
}
