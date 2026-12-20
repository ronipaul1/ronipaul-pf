import { useCallback, useEffect, useState } from "react";

/**
 * Coordinates staged 3D world hydration so Frame 0 initializes only Home Junction,
 * essential terrain/tracks, and the Bullet Train before progressively mounting
 * distant districts and stations once the scene is interactive.
 */
export function useSceneHydration(sceneReady: boolean, eager = false) {
  const [hydrationStage, setHydrationStage] = useState<number>(() => (eager ? 3 : 0));

  useEffect(() => {
    if (!sceneReady || hydrationStage >= 3) return;

    const t1 = window.setTimeout(() => setHydrationStage((s) => Math.max(s, 1)), 15);
    const t2 = window.setTimeout(() => setHydrationStage((s) => Math.max(s, 2)), 110);
    const t3 = window.setTimeout(() => setHydrationStage((s) => Math.max(s, 3)), 220);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [sceneReady, hydrationStage]);

  const forceCompleteHydration = useCallback(() => {
    setHydrationStage(3);
  }, []);

  return { hydrationStage, forceCompleteHydration };
}
