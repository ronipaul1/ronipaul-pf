import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  createSeededRandom,
  DAYTIME_ATMOSPHERE,
} from "../config/environmentConfig";

/**
 * Daytime gradient sky dome + slowly drifting soft clouds.
 * Uses a single lightweight GLSL sky gradient and instanced cloud puffs.
 */
export function SkyEnvironment() {
  const skyMeshRef = useRef<THREE.Mesh>(null);
  const cloudMeshRef = useRef<THREE.InstancedMesh>(null);

  const skyShader = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(DAYTIME_ATMOSPHERE.skyTopColor) },
        uMidColor: { value: new THREE.Color(DAYTIME_ATMOSPHERE.skyMidColor) },
        uHorizonColor: { value: new THREE.Color(DAYTIME_ATMOSPHERE.skyHorizonColor) },
        uSunDir: {
          value: new THREE.Vector3(...DAYTIME_ATMOSPHERE.sunPosition).normalize(),
        },
        uSunGlow: { value: new THREE.Color(DAYTIME_ATMOSPHERE.sunGlowColor) },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunGlow;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
          col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
          float sunAmt = max(dot(normalize(vWorldDir), uSunDir), 0.0);
          col += uSunGlow * pow(sunAmt, 14.0) * 0.35;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  const cloudData = useMemo(() => {
    const rand = createSeededRandom(4207);
    const puffs: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      speed: number;
    }> = [];

    // 26 cloud clusters made of 3-4 puffs each (~92 instanced puffs in 1 draw call)
    for (let c = 0; c < 26; c++) {
      const cx = rand() * 1800;
      const cy = 110 + rand() * 55;
      const cz = rand() * 1800;
      const clusterSpeed = 1.6 + rand() * 1.4;
      const puffCount = 3 + Math.floor(rand() * 2);

      for (let p = 0; p < puffCount; p++) {
        puffs.push({
          x: cx + (rand() - 0.5) * 38,
          y: cy + (rand() - 0.5) * 6,
          z: cz + (rand() - 0.5) * 22,
          sx: 22 + rand() * 24,
          sy: 7 + rand() * 6,
          sz: 16 + rand() * 18,
          speed: clusterSpeed,
        });
      }
    }
    return puffs;
  }, []);

  const puffGeom = useMemo(() => new THREE.IcosahedronGeometry(1, 2), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    return () => {
      skyShader.dispose();
      puffGeom.dispose();
    };
  }, [skyShader, puffGeom]);

  useFrame((state) => {
    const camX = state.camera.position.x;
    const camZ = state.camera.position.z;
    if (skyMeshRef.current) {
      skyMeshRef.current.position.set(camX, 0, camZ);
    }

    const mesh = cloudMeshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    const span = 1800;
    const originX = camX - span * 0.5;
    const originZ = camZ - span * 0.5;
    for (let i = 0; i < cloudData.length; i++) {
      const c = cloudData[i];
      const relX = (((c.x + t * c.speed - originX) % span) + span) % span;
      const relZ = (((c.z - originZ) % span) + span) % span;
      dummy.position.set(originX + relX, c.y, originZ + relZ);
      dummy.scale.set(c.sx, c.sy, c.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="sky-environment">
      <mesh ref={skyMeshRef} position={[440, 0, 260]} material={skyShader}>
        <sphereGeometry args={[2200, 28, 18]} />
      </mesh>

      <instancedMesh
        ref={cloudMeshRef}
        args={[puffGeom, undefined, cloudData.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.95}
          metalness={0}
          transparent
          opacity={0.86}
        />
      </instancedMesh>
    </group>
  );
}
