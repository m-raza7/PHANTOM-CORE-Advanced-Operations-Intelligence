import { useCallback, useMemo } from "react";

import {
  droneActions,
  useDroneStore,
  type Drone,
  type DroneCommand,
} from "../../store/drone.store";

// ============================================================
// PHANTOM CORE — USE DRONE SIMULATION
// ============================================================
// React hook for individual virtual drone management.
//
// Responsibilities:
// 1. Access a selected or specified virtual drone.
// 2. Read live drone telemetry.
// 3. Execute virtual flight commands.
// 4. Update altitude, speed and heading.
// 5. Control virtual camera and recording state.
// 6. Select a drone from the shared fleet.
//
// This hook operates only on simulated drone data.
// ============================================================

export interface UseDroneSimulationReturn {
  // Drone information
  drone: Drone | null;
  droneId: string | null;
  isSelected: boolean;

  // Drone status
  status: Drone["status"] | null;
  flightMode: Drone["flightMode"] | null;
  isAirborne: boolean;
  isReturning: boolean;
  isOnStandby: boolean;
  isEmergencyStopped: boolean;

  // Telemetry
  altitude: number;
  speed: number;
  heading: number;
  battery: number;
  signal: number;
  coordinates: Drone["coordinates"] | null;
  temperature: number;
  gpsSatellites: number;

  // Camera
  cameraConnected: boolean;
  isRecording: boolean;

  // Drone selection
  select: () => void;

  // Flight commands
  takeoff: () => void;
  land: () => void;
  returnToBase: () => void;
  hold: () => void;
  resume: () => void;
  emergencyStop: () => void;
  executeCommand: (command: DroneCommand) => void;

  // Telemetry controls
  setAltitude: (value: number) => void;
  setSpeed: (value: number) => void;
  setHeading: (value: number) => void;

  // Camera controls
  setCameraConnected: (connected: boolean) => void;
  setRecording: (recording: boolean) => void;
}

// ============================================================
// HOOK
// ============================================================

export function useDroneSimulation(droneId?: string): UseDroneSimulationReturn {
  // ----------------------------------------------------------
  // SHARED DRONE STORE
  // ----------------------------------------------------------

  const store = useDroneStore();

  // Use the provided ID or the currently selected drone.
  const activeDroneId = droneId ?? store.selectedDroneId;

  // Find the latest drone state from the shared store.
  const drone = useMemo(() => {
    return store.drones.find((item) => item.id === activeDroneId) ?? null;
  }, [store.drones, activeDroneId]);

  const isSelected = drone?.id === store.selectedDroneId;

  // ----------------------------------------------------------
  // DERIVED STATUS
  // ----------------------------------------------------------

  const isAirborne =
    drone?.status === "IN FLIGHT" ||
    drone?.status === "RETURNING" ||
    drone?.status === "HOLDING";

  const isReturning = drone?.status === "RETURNING";

  const isOnStandby = drone?.status === "STANDBY";

  const isEmergencyStopped = drone?.status === "EMERGENCY STOP";

  // ----------------------------------------------------------
  // DRONE SELECTION
  // ----------------------------------------------------------

  const select = useCallback(() => {
    if (!activeDroneId) return;

    droneActions.selectDrone(activeDroneId);
  }, [activeDroneId]);

  // ----------------------------------------------------------
  // FLIGHT COMMANDS
  // ----------------------------------------------------------

  const executeCommand = useCallback(
    (command: DroneCommand) => {
      if (!activeDroneId) return;

      droneActions.executeCommand(activeDroneId, command);
    },
    [activeDroneId],
  );

  const takeoff = useCallback(() => {
    executeCommand("TAKEOFF");
  }, [executeCommand]);

  const land = useCallback(() => {
    executeCommand("LAND");
  }, [executeCommand]);

  const returnToBase = useCallback(() => {
    executeCommand("RETURN");
  }, [executeCommand]);

  const hold = useCallback(() => {
    executeCommand("HOLD");
  }, [executeCommand]);

  const resume = useCallback(() => {
    executeCommand("RESUME");
  }, [executeCommand]);

  const emergencyStop = useCallback(() => {
    executeCommand("EMERGENCY STOP");
  }, [executeCommand]);

  // ----------------------------------------------------------
  // TELEMETRY CONTROLS
  // ----------------------------------------------------------

  const setAltitude = useCallback(
    (value: number) => {
      if (!activeDroneId || !Number.isFinite(value)) return;

      droneActions.setAltitude(activeDroneId, value);
    },
    [activeDroneId],
  );

  const setSpeed = useCallback(
    (value: number) => {
      if (!activeDroneId || !Number.isFinite(value)) return;

      droneActions.setSpeed(activeDroneId, value);
    },
    [activeDroneId],
  );

  const setHeading = useCallback(
    (value: number) => {
      if (!activeDroneId || !Number.isFinite(value)) return;

      const normalizedHeading = ((value % 360) + 360) % 360;

      droneActions.setHeading(activeDroneId, normalizedHeading);
    },
    [activeDroneId],
  );

  // ----------------------------------------------------------
  // CAMERA CONTROLS
  // ----------------------------------------------------------

  const setCameraConnected = useCallback(
    (connected: boolean) => {
      if (!activeDroneId) return;

      droneActions.setCameraConnected(activeDroneId, connected);
    },
    [activeDroneId],
  );

  const setRecording = useCallback(
    (recording: boolean) => {
      if (!activeDroneId) return;

      droneActions.setRecording(activeDroneId, recording);
    },
    [activeDroneId],
  );

  // ----------------------------------------------------------
  // RETURN
  // ----------------------------------------------------------

  return {
    // Drone
    drone,
    droneId: drone?.id ?? null,
    isSelected,

    // Status
    status: drone?.status ?? null,
    flightMode: drone?.flightMode ?? null,
    isAirborne: Boolean(isAirborne),
    isReturning: Boolean(isReturning),
    isOnStandby: Boolean(isOnStandby),
    isEmergencyStopped: Boolean(isEmergencyStopped),

    // Telemetry
    altitude: drone?.altitude ?? 0,
    speed: drone?.speed ?? 0,
    heading: drone?.heading ?? 0,
    battery: drone?.battery ?? 0,
    signal: drone?.signal ?? 0,
    coordinates: drone?.coordinates ?? null,
    temperature: drone?.temperature ?? 0,
    gpsSatellites: drone?.gpsSatellites ?? 0,

    // Camera
    cameraConnected: drone?.cameraConnected ?? false,
    isRecording: drone?.isRecording ?? false,

    // Selection
    select,

    // Flight commands
    takeoff,
    land,
    returnToBase,
    hold,
    resume,
    emergencyStop,
    executeCommand,

    // Telemetry controls
    setAltitude,
    setSpeed,
    setHeading,

    // Camera controls
    setCameraConnected,
    setRecording,
  };
}

export default useDroneSimulation;
