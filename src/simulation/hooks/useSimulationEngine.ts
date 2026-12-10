import { useCallback, useSyncExternalStore } from "react";

import {
  getSimulationSnapshot,
  subscribeToSimulation,
  startSimulation,
  pauseSimulation,
  resumeSimulation,
  stopSimulation,
  toggleSimulation,
  resetSimulation,
  setSimulationSpeed,
  increaseSimulationSpeed,
  decreaseSimulationSpeed,
} from "../engine/simulation.engine";

import type {
  SimulationEngineSnapshot,
  SimulationMapContext,
  SimulationScaleReading,
} from "../engine/simulation.engine";

import type { SimulationSpeed } from "../engine/simulation.clock";

// ============================================================
// PHANTOM CORE — USE SIMULATION ENGINE
// ============================================================
// React interface for the central simulation engine.
//
// Responsibilities:
// 1. Subscribe to simulation snapshots.
// 2. Expose simulation lifecycle controls.
// 3. Expose simulation speed controls.
// 4. Provide selected drone and fleet information.
// 5. Provide map and scale information.
// 6. Automatically update React components.
//
// All values represent a local virtual simulation.
// ============================================================

export interface UseSimulationEngineReturn {
  // Complete simulation snapshot
  snapshot: SimulationEngineSnapshot;

  // Simulation status
  isRunning: boolean;
  isPaused: boolean;

  // Fleet information
  selectedDrone: SimulationEngineSnapshot["selectedDrone"];
  fleetCount: number;
  airborneCount: number;

  // Map information
  map: SimulationMapContext;
  scale: SimulationScaleReading;

  // Clock information
  clock: SimulationEngineSnapshot["clock"];
  updatedAt: number;

  // Simulation controls
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  toggle: () => void;
  reset: () => void;

  // Speed controls
  setSpeed: (speed: SimulationSpeed) => void;
  increaseSpeed: () => SimulationSpeed;
  decreaseSpeed: () => SimulationSpeed;

  // Additional engine information
  getElapsedTime: () => number;
  getFormattedElapsedTime: () => string;
  getTelemetryAnnouncement: () => string;
  getMapAnnouncement: () => string;
  getOperationalAnnouncement: () => string;
}

// ============================================================
// HOOK
// ============================================================

export function useSimulationEngine(): UseSimulationEngineReturn {
  // ----------------------------------------------------------
  // Subscribe to the central simulation engine
  // ----------------------------------------------------------

  const snapshot = useSyncExternalStore(
    subscribeToSimulation,
    getSimulationSnapshot,
    getSimulationSnapshot,
  );

  // ----------------------------------------------------------
  // SIMULATION LIFECYCLE
  // ----------------------------------------------------------

  const start = useCallback(() => {
    startSimulation();
  }, []);

  const pause = useCallback(() => {
    pauseSimulation();
  }, []);

  const resume = useCallback(() => {
    resumeSimulation();
  }, []);

  const stop = useCallback(() => {
    stopSimulation();
  }, []);

  const toggle = useCallback(() => {
    toggleSimulation();
  }, []);

  const reset = useCallback(() => {
    resetSimulation();
  }, []);

  // ----------------------------------------------------------
  // SIMULATION SPEED
  // ----------------------------------------------------------

  const setSpeed = useCallback((speed: SimulationSpeed) => {
    setSimulationSpeed(speed);
  }, []);

  const increaseSpeed = useCallback(() => {
    return increaseSimulationSpeed();
  }, []);

  const decreaseSpeed = useCallback(() => {
    return decreaseSimulationSpeed();
  }, []);

  // ----------------------------------------------------------
  // DERIVED STATE
  // ----------------------------------------------------------

  const isRunning = snapshot.running;

  const isPaused = snapshot.clock.status === "PAUSED";

  // ----------------------------------------------------------
  // ENGINE INFORMATION
  // ----------------------------------------------------------

  const getElapsedTime = useCallback(() => {
    return snapshot.clock.elapsedTime;
  }, [snapshot.clock]);

  const getFormattedElapsedTime = useCallback(() => {
    // Read directly from the engine through the current snapshot
    // only if your clock state contains a formatted time field.
    const elapsed = snapshot.clock.elapsedTime;

    const totalSeconds = Math.floor(elapsed);

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [hours, minutes, seconds]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  }, [snapshot.clock]);

  // ----------------------------------------------------------
  // VOICE ANNOUNCEMENTS
  // ----------------------------------------------------------

  const getTelemetryAnnouncement = useCallback(() => {
    // The engine exposes this method through its singleton.
    return snapshot.selectedDrone
      ? [
          `${snapshot.selectedDrone.name}, unit ${snapshot.selectedDrone.id}.`,
          `Status: ${snapshot.selectedDrone.status}.`,
          `Altitude ${snapshot.selectedDrone.altitude.toFixed(1)} meters.`,
          `Ground speed ${snapshot.selectedDrone.speed.toFixed(1)} meters per second.`,
          `Heading ${snapshot.selectedDrone.heading.toFixed(0)} degrees.`,
          `Battery ${snapshot.selectedDrone.battery.toFixed(0)} percent.`,
          `Signal strength ${snapshot.selectedDrone.signal.toFixed(0)} percent.`,
        ].join(" ")
      : "PHANTOM CORE reporting. No virtual aircraft is currently selected.";
  }, [snapshot.selectedDrone]);

  const getMapAnnouncement = useCallback(() => {
    return [
      "Map update.",
      `Zoom level ${snapshot.map.zoom.toFixed(1)}.`,
      `Approximate map resolution: ${snapshot.scale.metersPerPixel.toFixed(2)} meters per pixel.`,
      `Scale reading: ${snapshot.scale.label}.`,
    ].join(" ");
  }, [snapshot.map, snapshot.scale]);

  const getOperationalAnnouncement = useCallback(() => {
    return [
      "PHANTOM CORE operational update.",
      `Fleet size: ${snapshot.fleetCount}.`,
      `Airborne virtual units: ${snapshot.airborneCount}.`,
      snapshot.selectedDrone
        ? `Selected unit: ${snapshot.selectedDrone.id}.`
        : "No virtual unit is selected.",
      `Simulation status: ${snapshot.running ? "running" : "not running"}.`,
    ].join(" ");
  }, [
    snapshot.fleetCount,
    snapshot.airborneCount,
    snapshot.selectedDrone,
    snapshot.running,
  ]);

  // ----------------------------------------------------------
  // RETURN
  // ----------------------------------------------------------

  return {
    // Snapshot
    snapshot,

    // Status
    isRunning,
    isPaused,

    // Fleet
    selectedDrone: snapshot.selectedDrone,
    fleetCount: snapshot.fleetCount,
    airborneCount: snapshot.airborneCount,

    // Map
    map: snapshot.map,
    scale: snapshot.scale,

    // Clock
    clock: snapshot.clock,
    updatedAt: snapshot.updatedAt,

    // Lifecycle
    start,
    pause,
    resume,
    stop,
    toggle,
    reset,

    // Speed
    setSpeed,
    increaseSpeed,
    decreaseSpeed,

    // Additional information
    getElapsedTime,
    getFormattedElapsedTime,
    getTelemetryAnnouncement,
    getMapAnnouncement,
    getOperationalAnnouncement,
  };
}

export default useSimulationEngine;
