import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { TrainPoseRef } from "./TrainController";

export type CameraFollowMode = "tracking" | "free";

interface TrackingCameraProps {
  mode: CameraFollowMode;
  poseRef: React.MutableRefObject<TrainPoseRef>;
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);

/**
 * Dual-mode camera controller:
 * - "tracking": Smooths heading direction while staying locked relative to leadPosition
 *   so the aerodynamic nose and trailing coaches remain framed at any simulation speed.
 * - "free": Releases camera to OrbitControls centered near the train's live position.
 */
export function TrackingCamera({ mode, poseRef }: TrackingCameraProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const initializedRef = useRef(false);

  const smoothForwardRef = useRef(new THREE.Vector3(0, 0, 1));
  const smoothTargetRef = useRef(new THREE.Vector3());
  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredTargetRef = useRef(new THREE.Vector3());
  const rightVecRef = useRef(new THREE.Vector3());

  const computeTrackingVectors = (forwardDir: THREE.Vector3) => {
    const { leadPosition } = poseRef.current;
    const right = rightVecRef.current.crossVectors(WORLD_UP, forwardDir).normalize();
    if (right.lengthSq() < 0.0001) right.set(1, 0, 0);

    desiredPosRef.current
      .copy(leadPosition)
      .addScaledVector(forwardDir, 30)
      .addScaledVector(right, 17.5)
      .addScaledVector(WORLD_UP, 7.2);

    desiredTargetRef.current
      .copy(leadPosition)
      .addScaledVector(forwardDir, -13)
      .addScaledVector(WORLD_UP, 2.0);
  };

  useEffect(() => {
    smoothForwardRef.current.copy(poseRef.current.leadForward);
    computeTrackingVectors(smoothForwardRef.current);

    if (!initializedRef.current) {
      camera.position.copy(desiredPosRef.current);
      smoothTargetRef.current.copy(desiredTargetRef.current);
      camera.lookAt(smoothTargetRef.current);
      initializedRef.current = true;
    } else if (mode === "free" && controlsRef.current) {
      controlsRef.current.target.copy(desiredTargetRef.current);
      controlsRef.current.update();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);

    if (mode === "tracking") {
      // Smooth heading only — zero speed-proportional lag along the track
      const headingAlpha = 1 - Math.exp(-4.5 * dt);
      smoothForwardRef.current
        .lerp(poseRef.current.leadForward, headingAlpha)
        .normalize();

      computeTrackingVectors(smoothForwardRef.current);
      camera.position.copy(desiredPosRef.current);
      smoothTargetRef.current.copy(desiredTargetRef.current);

      // Keep camera cleanly above local track elevation
      const minY = poseRef.current.leadPosition.y + 1.8;
      if (camera.position.y < minY) camera.position.y = minY;

      camera.lookAt(smoothTargetRef.current);
      return;
    }

    const controls = controlsRef.current;
    if (controls) {
      if (controls.target.y < 0.35) controls.target.y = 0.35;
      if (camera.position.y < 0.55) camera.position.y = 0.55;
      controls.update();
    }
  });

  if (mode === "free") {
    return (
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={5}
        maxDistance={150}
        maxPolarAngle={Math.PI * 0.486}
        minPolarAngle={0.05}
      />
    );
  }

  return null;
}
