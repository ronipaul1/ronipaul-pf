import * as THREE from "three";
import { WHEEL_RADIUS } from "../train/trainConstants";

export interface WheelTarget {
  group: THREE.Object3D;
  spinSign: 1 | -1;
}

/**
 * Collects all `train-wheelset` groups inside a coach hierarchy once on mount
 * so wheels can be rotated imperatively at 60fps with zero React re-renders.
 */
export function collectCoachWheelTargets(
  coachRoot: THREE.Object3D,
  isRearOrientation: boolean
): WheelTarget[] {
  const targets: WheelTarget[] = [];
  const spinSign: 1 | -1 = isRearOrientation ? -1 : 1;

  coachRoot.traverse((obj) => {
    if (obj.name === "train-wheelset") {
      targets.push({ group: obj, spinSign });
    }
  });

  return targets;
}

/**
 * Updates wheelset rotations directly from cumulative distance traveled along the track.
 */
export function applyWheelRotationFromDistance(
  targets: WheelTarget[],
  distanceTraveled: number
): void {
  const angle = distanceTraveled / WHEEL_RADIUS;
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    t.group.rotation.x = angle * t.spinSign;
  }
}
