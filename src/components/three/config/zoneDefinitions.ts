import { ACTIVE_STATION_CONFIGS } from "../stations/stationConfig";

export type EnvironmentZoneId =
  | "rural-bengal"
  | "river-valley"
  | "natural-hills"
  | "urban-india"
  | "tech-district";

export interface EnvironmentZoneDefinition {
  id: EnvironmentZoneId;
  name: string;
  startDistance: number;
  endDistance: number;
  description: string;
}

/**
 * Environmental zones mapped cleanly to route arc-length distances (0 .. ~1460m).
 * Adjacent zones intentionally overlap slightly at boundaries for smooth transitions.
 */
export const ENVIRONMENT_ZONES: EnvironmentZoneDefinition[] = [
  {
    id: "rural-bengal",
    name: "Rural Bengal",
    startDistance: 0,
    endDistance: 390,
    description: "Paddy fields, coconut palms, banana groves, ponds, and Bengal village homes.",
  },
  {
    id: "river-valley",
    name: "Rivers & Waterways",
    startDistance: 340,
    endDistance: 610,
    description: "Flowing Indian river, ghat steps, traditional boats, and elevated railway bridge.",
  },
  {
    id: "natural-hills",
    name: "Natural Landscapes",
    startDistance: 560,
    endDistance: 910,
    description: "Rolling green hills, forest patches, rocky outcrops, and scenic valley overlook.",
  },
  {
    id: "urban-india",
    name: "Urban India",
    startDistance: 860,
    endDistance: 1200,
    description: "Indian apartments, local shops, left-hand road traffic, auto-rickshaws, and signals.",
  },
  {
    id: "tech-district",
    name: "Technology & Innovation District",
    startDistance: 1150,
    endDistance: 5050,
    description: "University, business, tech park, startup, AI research & destination corridor.",
  },
];

/**
 * Station footprints kept clear of intrusive procedural buildings/trees
 * across all nine Phase 5E integrated portfolio stations.
 */
export const RESERVED_STATION_CLEAR_ZONES: Array<{
  distance: number;
  radius: number;
  platformSide: 1 | -1;
  sideClearance: number;
}> = ACTIVE_STATION_CONFIGS.map((cfg) => ({
  distance: cfg.stopDistance - 36,
  radius: 72,
  platformSide: cfg.platformSide,
  sideClearance: cfg.phase5eStopOrder >= 4 ? 72 : cfg.phase5eStopOrder === 3 ? 54 : 42,
}));
