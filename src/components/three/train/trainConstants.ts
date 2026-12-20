/**
 * Shared physical dimensions and coordinate conventions for RP Developer Express.
 *
 * Coordinate convention (1 unit = 1 meter):
 * - +Z: Forward travel direction (Front nose points toward +Z)
 * - +Y: Upward
 * - +X / -X: Symmetric transverse sides
 * - Y = 0: Track ballast / ground datum
 */

export const TRACK_GAUGE = 1.435;
export const RAIL_HALF_GAUGE = TRACK_GAUGE / 2;
export const RAIL_HEIGHT = 0.16;
export const SLEEPER_HEIGHT = 0.10;
export const RAIL_TOP_Y = SLEEPER_HEIGHT + RAIL_HEIGHT; // 0.26m above ballast datum

export const WHEEL_RADIUS = 0.43;
export const WHEEL_TREAD_WIDTH = 0.135;
export const AXLE_Y = RAIL_TOP_Y + WHEEL_RADIUS; // 0.69m

export const COACH_WIDTH = 3.16;
export const COACH_HALF_WIDTH = COACH_WIDTH / 2; // 1.58m
export const BODY_BOTTOM_Y = 0.86;
export const BODY_TOP_Y = 3.84;
export const BODY_HEIGHT = BODY_TOP_Y - BODY_BOTTOM_Y; // 2.98m

export const PASSENGER_COACH_LENGTH = 24.0;
export const DRIVING_BODY_REAR_Z = -12.0; // Matches passenger coach rear face
export const DRIVING_NOSE_START_Z = 3.8; // Where straight body transitions into nose
export const DRIVING_NOSE_TIP_Z = 13.85; // Total driving coach length = 25.85m

export const COACH_GAP = 0.56;
export const GANGWAY_WIDTH = 2.04;
export const GANGWAY_HEIGHT = 2.38;

export const BOGIE_WHEELBASE = 2.5;
export const PASSENGER_BOGIE_Z = 8.4;
export const DRIVING_REAR_BOGIE_Z = -8.4;
export const DRIVING_FRONT_BOGIE_Z = 3.6;

export const DEFAULT_COACH_COUNT = 4;
export const MIN_COACH_COUNT = 2;
export const MAX_COACH_COUNT = 6;
