import { useCallback, useEffect, useRef, useState } from "react";
import type { SimulationTelemetry } from "../three/simulation/TrainController";
import { PORTFOLIO_STATIONS } from "../three/route/stationDefinitions";

interface UseStationArrivalOptions {
  telemetry: SimulationTelemetry;
  /** True only when visitor is in the active railway journey (e.g., past pre-boarding). */
  enabled: boolean;
  /** Allows Station 01 ("Ready to Depart") to display when loaded directly with ?station=0. */
  allowReadyAtOrigin?: boolean;
}

/**
 * Authoritative Phase 8 station arrival state manager shared across the homepage
 * and simulation preview. Guarantees:
 * - Only one card is visible at a time
 * - Opens automatically once the train completely stops at a station
 * - Stays open indefinitely until Close or Continue Journey is activated
 * - Resets cleanly upon departing or jumping to another station
 */
export function useStationArrivalState({
  telemetry,
  enabled,
  allowReadyAtOrigin = false,
}: UseStationArrivalOptions) {
  const [arrivalToken, setArrivalToken] = useState(1);
  const [dismissedToken, setDismissedToken] = useState<number | null>(null);

  const prevStatusRef = useRef(telemetry.status);
  const prevStationIdxRef = useRef(telemetry.currentStationIndex);

  const isStoppedStatus =
    telemetry.status === "At Station" ||
    telemetry.status === "Journey Completed" ||
    (allowReadyAtOrigin && telemetry.status === "Ready to Depart");

  const isStoppedAtStation = enabled && telemetry.currentSpeed === 0 && isStoppedStatus;

  useEffect(() => {
    const prevStatus = prevStatusRef.current;
    const prevIdx = prevStationIdxRef.current;
    prevStatusRef.current = telemetry.status;
    prevStationIdxRef.current = telemetry.currentStationIndex;

    const wasMoving =
      prevStatus === "Departing" ||
      prevStatus === "Traveling" ||
      prevStatus === "Approaching Station" ||
      prevStatus === "Arriving";

    const justArrived =
      (telemetry.status === "At Station" || telemetry.status === "Journey Completed") &&
      (wasMoving || prevIdx !== telemetry.currentStationIndex);

    const jumpedStationWhileStopped =
      isStoppedStatus && prevIdx !== telemetry.currentStationIndex;

    if (justArrived || jumpedStationWhileStopped) {
      setArrivalToken((t) => t + 1);
      setDismissedToken(null);
    }

    // Also clear any dismissed state once the train begins moving toward the next station
    if (
      telemetry.status === "Departing" ||
      telemetry.status === "Traveling" ||
      telemetry.status === "Approaching Station" ||
      telemetry.status === "Arriving"
    ) {
      setDismissedToken(null);
    }
  }, [telemetry.status, telemetry.currentStationIndex, isStoppedStatus]);

  const showCard = isStoppedAtStation && dismissedToken !== arrivalToken;
  const canReopenCard = isStoppedAtStation && dismissedToken === arrivalToken;

  const closeCard = useCallback(() => {
    setDismissedToken(arrivalToken);
  }, [arrivalToken]);

  const reopenCard = useCallback(() => {
    setDismissedToken(null);
  }, []);

  const continueJourney = useCallback(
    (departFn: () => void) => {
      if (!enabled) return;
      setDismissedToken(arrivalToken);
      if (PORTFOLIO_STATIONS.length > 1) {
        departFn();
      }
    },
    [enabled, arrivalToken]
  );

  const resetArrivalState = useCallback(() => {
    setDismissedToken(null);
    setArrivalToken((t) => t + 1);
  }, []);

  return {
    stationId: telemetry.currentStation.id,
    isStoppedAtStation,
    showCard,
    canReopenCard,
    closeCard,
    reopenCard,
    continueJourney,
    resetArrivalState,
  };
}
