import { memo } from "react";
import type { RailwayRouteData } from "../route/railwayRoute";
import type { TrainPoseRef } from "../simulation/TrainController";
import { ACTIVE_STATION_CONFIGS } from "../stations/stationConfig";
import { RailwayStation } from "../stations/RailwayStation";
import { TrackBed } from "./TrackBed";
import { RailwaySleepers } from "./RailwaySleepers";
import { RailwayRails } from "./RailwayRails";

interface RailwayTrackProps {
  route: RailwayRouteData;
  coachCount: number;
  activeStationId?: string;
  poseRef?: React.MutableRefObject<TrainPoseRef>;
  /** Progressive station mount tier (0..3) so Frame 0 prioritizes Home Junction */
  hydrationStage?: number;
  /** Optional station index forced immediately at stage 0 (e.g. direct ?station=N links) */
  eagerStationIndex?: number;
}

function shouldMountStation(idx: number, hydrationStage: number, eagerStationIndex: number): boolean {
  if (idx === 0 || idx === eagerStationIndex) return true;
  if (hydrationStage >= 3) return true;
  if (hydrationStage === 2) return idx <= 4;
  if (hydrationStage === 1) return idx <= 2;
  return false;
}

/**
 * Complete continuous closed-loop railway infrastructure assembly:
 * track bed, elevated viaduct, instanced sleepers, twin steel rails,
 * and active modular Indian railway stations integrated progressively.
 */
export const RailwayTrack = memo(function RailwayTrack({
  route,
  coachCount,
  activeStationId,
  poseRef,
  hydrationStage = 3,
  eagerStationIndex = 0,
}: RailwayTrackProps) {
  return (
    <group name="railway-track">
      <TrackBed route={route} />
      <RailwaySleepers route={route} />
      <RailwayRails route={route} />

      {ACTIVE_STATION_CONFIGS.map((cfg, idx) =>
        shouldMountStation(idx, hydrationStage, eagerStationIndex) ? (
          <RailwayStation
            key={cfg.id}
            config={cfg}
            route={route}
            coachCount={coachCount}
            isActiveStop={cfg.id === activeStationId}
            poseRef={poseRef}
          />
        ) : null
      )}
    </group>
  );
});
