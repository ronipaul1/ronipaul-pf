export interface AdaptiveRenderQuality {
  isLowPower: boolean;
  dpr: [number, number];
  shadowMapSize: 512 | 1024;
  envResolution: 32 | 64 | 128;
  terrainSegments: number;
  antialias: boolean;
}

let cachedQuality: AdaptiveRenderQuality | null = null;

/**
 * Computes an adaptive WebGL quality preset once per session without forcing
 * restarts or runtime shader swaps on mobile or low-core hardware.
 */
export function getAdaptiveRenderQuality(): AdaptiveRenderQuality {
  if (cachedQuality) return cachedQuality;

  if (typeof window === "undefined") {
    cachedQuality = {
      isLowPower: false,
      dpr: [1, 1.5],
      shadowMapSize: 1024,
      envResolution: 32,
      terrainSegments: 20,
      antialias: true,
    };
    return cachedQuality;
  }

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 8;
  const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;
  const isSmallScreen = window.innerWidth < 768;
  const isCoarsePointer =
    typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;

  const isLowPower = cores <= 4 || mem <= 4 || (isSmallScreen && isCoarsePointer);

  cachedQuality = isLowPower
    ? {
        isLowPower: true,
        dpr: [1, 1.25],
        shadowMapSize: 512,
        envResolution: 32,
        terrainSegments: 16,
        antialias: true,
      }
    : {
        isLowPower: false,
        dpr: [1, 1.5],
        shadowMapSize: 1024,
        envResolution: 32,
        terrainSegments: 20,
        antialias: true,
      };

  return cachedQuality;
}
