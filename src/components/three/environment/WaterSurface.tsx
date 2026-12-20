import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface WaterSurfaceProps {
  geometry: THREE.BufferGeometry;
}

/**
 * Lightweight animated river water shader producing gentle flowing ripples
 * and daytime sunlight shimmer without expensive planar reflection passes.
 */
export function WaterSurface({ geometry }: WaterSurfaceProps) {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uDeepColor: { value: new THREE.Color("#134759") },
        uShallowColor: { value: new THREE.Color("#276e7a") },
        uHighlightColor: { value: new THREE.Color("#bfe6f7") },
        uSunDir: { value: new THREE.Vector3(0.6, 0.55, 0.58).normalize() },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec3 pos = position;
          pos.y += sin(pos.x * 0.18 + uTime * 1.4) * 0.045 + cos(pos.z * 0.16 - uTime * 1.1) * 0.045;
          vec4 worldPos = modelMatrix * vec4(pos, 1.0);
          vWorldPos = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uHighlightColor;
        uniform vec3 uSunDir;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        void main() {
          float bankMask = 1.0 - abs(vUv.y * 2.0 - 1.0);
          vec3 baseCol = mix(uShallowColor, uDeepColor, smoothstep(0.05, 0.55, bankMask));

          // Animated dual-wave pseudo-normal for crisp daytime specular glint
          float w1 = sin(vWorldPos.x * 0.35 + vWorldPos.z * 0.22 + uTime * 1.8);
          float w2 = cos(vWorldPos.x * 0.28 - vWorldPos.z * 0.42 + uTime * 1.3);
          vec3 n = normalize(vec3((w1 + w2) * 0.12, 1.0, (w1 - w2) * 0.12));

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          vec3 halfVec = normalize(uSunDir + viewDir);
          float spec = pow(max(dot(n, halfVec), 0.0), 42.0);
          float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);

          vec3 col = baseCol + uHighlightColor * (spec * 0.12 + fresnel * 0.08);
          float alpha = mix(0.72, 0.94, smoothstep(0.0, 0.22, bankMask));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }, []);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return <mesh geometry={geometry} material={material} receiveShadow />;
}
