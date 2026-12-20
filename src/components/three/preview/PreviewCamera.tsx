import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  COACH_GAP,
  DRIVING_NOSE_TIP_Z,
  PASSENGER_COACH_LENGTH,
} from "../train/trainConstants";

export type CameraPresetKey =
  | "threeQuarter"
  | "front"
  | "side"
  | "rear"
  | "top"
  | "nose";

interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

function getPresetPose(preset: CameraPresetKey, coachCount: number): CameraPose {
  const coachPitch = PASSENGER_COACH_LENGTH + COACH_GAP;
  const frontCoachZ = ((coachCount - 1) * coachPitch) / 2;
  const noseTipZ = frontCoachZ + DRIVING_NOSE_TIP_Z;
  const rearTipZ = -noseTipZ;

  switch (preset) {
    case "threeQuarter":
      // Matches the reference image hero angle showing the aerodynamic nose + branding + coaches
      return {
        position: [13.5, 4.1, noseTipZ + 12.0],
        target: [0.0, 2.0, frontCoachZ - 3.5],
      };
    case "front":
      return {
        position: [0.0, 2.4, noseTipZ + 14.5],
        target: [0.0, 1.9, frontCoachZ + 4.0],
      };
    case "side":
      return {
        position: [Math.max(58, coachCount * 22.5), 4.6, 0.0],
        target: [0.0, 2.1, 0.0],
      };
    case "rear":
      return {
        position: [-12.0, 4.0, rearTipZ - 12.0],
        target: [0.0, 2.0, -frontCoachZ + 3.0],
      };
    case "top":
      return {
        position: [0.01, Math.max(62, coachCount * 24.0), 0.0],
        target: [0.0, 1.8, 0.0],
      };
    case "nose":
      return {
        position: [6.8, 2.55, noseTipZ + 5.0],
        target: [0.0, 1.9, frontCoachZ + 5.2],
      };
  }
}

interface PreviewCameraProps {
  preset: CameraPresetKey;
  presetTrigger: number;
  coachCount: number;
}

/**
 * OrbitControls + smooth camera preset transitions with ground-clipping protection.
 */
export function PreviewCamera({
  preset,
  presetTrigger,
  coachCount,
}: PreviewCameraProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const animatingRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredTargetRef = useRef(new THREE.Vector3());
  const initializedRef = useRef(false);

  useEffect(() => {
    const pose = getPresetPose(preset, coachCount);
    if (!initializedRef.current) {
      camera.position.set(...pose.position);
      if (controlsRef.current) {
        controlsRef.current.target.set(...pose.target);
        controlsRef.current.update();
      }
      initializedRef.current = true;
      return;
    }

    desiredPosRef.current.set(...pose.position);
    desiredTargetRef.current.set(...pose.target);
    animatingRef.current = true;
  }, [preset, presetTrigger, coachCount, camera]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (animatingRef.current) {
      const alpha = 1 - Math.exp(-6.5 * delta);
      camera.position.lerp(desiredPosRef.current, alpha);
      controls.target.lerp(desiredTargetRef.current, alpha);

      if (
        camera.position.distanceTo(desiredPosRef.current) < 0.05 &&
        controls.target.distanceTo(desiredTargetRef.current) < 0.05
      ) {
        camera.position.copy(desiredPosRef.current);
        controls.target.copy(desiredTargetRef.current);
        animatingRef.current = false;
      }
    }

    // Clamp target height & camera clearance so inspection never clips underground
    if (controls.target.y < 0.35) controls.target.y = 0.35;
    if (controls.target.y > 12) controls.target.y = 12;
    if (camera.position.y < 0.55) camera.position.y = 0.55;

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      enablePan
      screenSpacePanning={false}
      minDistance={4.8}
      maxDistance={125}
      maxPolarAngle={Math.PI * 0.486}
      minPolarAngle={0.05}
      onStart={() => {
        // Immediately yield control back to user on drag/pinch
        animatingRef.current = false;
      }}
    />
  );
}
