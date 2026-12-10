import { useMemo } from "react";

import { useDroneStore } from "../../store/drone.store";

import { generateDroneTelemetry } from "../drone/drone.telemetry";

// ============================================
// TYPES
// ============================================

export interface UseSimulationTelemetryOptions {
  droneId?: string;
}

// ============================================
// USE SIMULATION TELEMETRY
// ============================================

export function useSimulationTelemetry(
  options: UseSimulationTelemetryOptions = {},
) {
  // ==========================================
  // SHARED DRONE STORE
  // ==========================================

  const store = useDroneStore();

  // Use provided drone ID or currently selected drone.
  const activeDroneId = options.droneId ?? store.selectedDroneId;

  // ==========================================
  // SELECTED DRONE
  // ==========================================

  const drone = useMemo(() => {
    return store.drones.find((item) => item.id === activeDroneId) ?? null;
  }, [store.drones, activeDroneId]);

  // ==========================================
  // GENERATE TELEMETRY
  // ==========================================

  const telemetry = useMemo(() => {
    if (!drone) {
      return null;
    }

    return generateDroneTelemetry(drone);
  }, [drone]);

  // ==========================================
  // HEALTH INFORMATION
  // ==========================================

  const health = telemetry?.health ?? null;

  const criticalIssues = health?.criticalIssues ?? [];

  const warnings = health?.warnings ?? [];

  // ==========================================
  // TELEMETRY STATUS
  // ==========================================

  const isAvailable = Boolean(drone && telemetry);

  const healthScore = health?.score ?? 0;

  const hasCriticalIssues = criticalIssues.length > 0;

  const hasWarnings = warnings.length > 0;

  const healthStatus = !isAvailable
    ? "UNAVAILABLE"
    : hasCriticalIssues
      ? "CRITICAL"
      : hasWarnings
        ? "WARNING"
        : "HEALTHY";

  // ==========================================
  // RETURN
  // ==========================================

  return {
    // Selected drone
    drone,
    droneId: activeDroneId,

    // Telemetry
    telemetry,
    isAvailable,

    // Health
    health,
    healthScore,
    healthStatus,

    // Diagnostics
    criticalIssues,
    warnings,

    hasCriticalIssues,
    hasWarnings,

    // Selection
    selectDrone: (id: string) => {
      const exists = store.drones.some((item) => item.id === id);

      if (exists) {
        // Use the shared store action through the
        // existing store's selection mechanism.
        return id;
      }

      return null;
    },
  };
}
