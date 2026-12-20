import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { DAYTIME_ATMOSPHERE } from "../config/environmentConfig";
import { getAdaptiveRenderQuality } from "../config/performanceConfig";
import type { TrainPoseRef } from "../simulation/TrainController";

interface EnvironmentLightingProps {
  poseRef?: React.MutableRefObject<TrainPoseRef>;
  /** Defer offscreen PMREM cubemap synthesis slightly past Frame 0 */
  enableEnvMap?: boolean;
}

/**
 * Centralized daytime Indian sunlight, sky bounce, atmospheric fog,
 * and studio softbox environment reflections tracking the live train corridor.
 */
export function EnvironmentLighting({
  poseRef,
  enableEnvMap = true,
}: EnvironmentLightingProps) {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const sunOffset = useMemo(() => new THREE.Vector3(180, 290, 210), []);
  const quality = useMemo(() => getAdaptiveRenderQuality(), []);

  useFrame(() => {
    const light = dirLightRef.current;
    if (!light || !poseRef) return;
    const lead = poseRef.current.leadPosition;
    light.target.position.copy(lead);
    light.target.updateMatrixWorld();
    light.position.copy(lead).add(sunOffset);
  });

  return (
    <group name="environment-lighting">
      <color attach="background" args={[DAYTIME_ATMOSPHERE.fogColor]} />
      <fog
        attach="fog"
        args={[
          DAYTIME_ATMOSPHERE.fogColor,
          DAYTIME_ATMOSPHERE.fogNear,
          DAYTIME_ATMOSPHERE.fogFar,
        ]}
      />

      <ambientLight intensity={DAYTIME_ATMOSPHERE.ambientIntensity} />
      <hemisphereLight
        args={[
          DAYTIME_ATMOSPHERE.hemiSkyColor,
          DAYTIME_ATMOSPHERE.hemiGroundColor,
          DAYTIME_ATMOSPHERE.hemiIntensity,
        ]}
      />
      <directionalLight
        ref={dirLightRef}
        position={DAYTIME_ATMOSPHERE.sunPosition}
        color={DAYTIME_ATMOSPHERE.sunColor}
        intensity={DAYTIME_ATMOSPHERE.sunIntensity}
        castShadow
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-camera-near={20}
        shadow-camera-far={900}
        shadow-camera-left={-190}
        shadow-camera-right={190}
        shadow-camera-top={190}
        shadow-camera-bottom={-190}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-280, 140, -180]}
        color={DAYTIME_ATMOSPHERE.fillColor}
        intensity={DAYTIME_ATMOSPHERE.fillIntensity}
      />

      {enableEnvMap && (
        <Environment resolution={quality.envResolution}>
          <group rotation={[-Math.PI / 3, 0, 0]}>
            <Lightformer
              form="rect"
              intensity={1.6}
              color="#fff8ea"
              scale={[40, 10, 1]}
              position={[0, 14, -10]}
            />
            <Lightformer
              form="rect"
              intensity={0.85}
              color="#cbe3ff"
              scale={[40, 8, 1]}
              position={[18, 8, 12]}
              rotation={[0, -Math.PI / 2, 0]}
            />
            <Lightformer
              form="rect"
              intensity={0.65}
              color="#d8e8c8"
              scale={[40, 6, 1]}
              position={[-18, 6, 8]}
              rotation={[0, Math.PI / 2, 0]}
            />
          </group>
        </Environment>
      )}
    </group>
  );
}
