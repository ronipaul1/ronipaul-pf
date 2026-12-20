import { memo } from "react";
import type { RailwayRouteData } from "../route/railwayRoute";
import type { TrainPoseRef } from "../simulation/TrainController";
import { SkyEnvironment } from "./SkyEnvironment";
import { EnvironmentLighting } from "./EnvironmentLighting";
import { Terrain } from "./Terrain";
import { AgriculturalFields } from "./AgriculturalFields";
import { RuralVillage } from "./RuralVillage";
import { River } from "./River";
import { RailwayBridge } from "./RailwayBridge";
import { NaturalLandscape } from "./NaturalLandscape";
import { RoadNetwork } from "./RoadNetwork";
import { AmbientVehicles } from "./AmbientVehicles";
import { UrbanDistrict } from "./UrbanDistrict";
import { TechnologyDistrict } from "./TechnologyDistrict";
import { Vegetation } from "./Vegetation";
import { RailwayInfrastructure } from "./RailwayInfrastructure";

interface IndianEnvironmentProps {
  route: RailwayRouteData;
  poseRef?: React.MutableRefObject<TrainPoseRef>;
  /** Progressive mounting stage: 0 = home/rural/river essentials, 1 = urban/roads, 2+ = tech corridor */
  hydrationStage?: number;
}

/**
 * Master Phase 4 + 5E 3D Indian Railway Environment composer.
 * Surrounds the complete loop corridor with Rural Bengal plains, river crossing,
 * natural hills, urban India, technology/innovation districts, vegetation, and OHE.
 */
export const IndianEnvironment = memo(function IndianEnvironment({
  route,
  poseRef,
  hydrationStage = 3,
}: IndianEnvironmentProps) {
  return (
    <group name="indian-environment">
      <SkyEnvironment />
      <EnvironmentLighting poseRef={poseRef} enableEnvMap />
      <Terrain />
      <AgriculturalFields />
      <RuralVillage />
      <River />
      <RailwayBridge route={route} />
      <NaturalLandscape />
      <Vegetation />
      <RailwayInfrastructure route={route} />
      {hydrationStage >= 1 && (
        <>
          <RoadNetwork route={route} />
          <AmbientVehicles route={route} />
          <UrbanDistrict route={route} />
        </>
      )}
      {hydrationStage >= 2 && <TechnologyDistrict route={route} />}
    </group>
  );
});
