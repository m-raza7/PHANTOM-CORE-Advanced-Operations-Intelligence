import {
  droneActions,
  getAllDronesFromStore,
  getSelectedDroneFromStore,
  type Drone,
} from "../../store/drone.store";

import {
  simulationClock,
  type SimulationClockState,
  type SimulationSpeed,
} from "./simulation.clock";

import {
  simulateDroneStep,
  type DroneSimulationEvent,
} from "../drone/drone.simulator";

import {
  generateDroneTelemetry,
  telemetryHistory,
} from "../drone/drone.telemetry";

import { eventBus } from "../events/event-bus";

import type {
  SimulationEvent,
  SimulationEventCategory,
  SimulationEventSeverity,
  SimulationEventType,
} from "../events/event.types";

// ============================================================
// PHANTOM CORE — SIMULATION ENGINE
// ============================================================
// Central coordinator for the local virtual drone simulation.
//
// Responsibilities:
// 1. Control the shared simulation clock.
// 2. Simulate all virtual drones on every clock tick.
// 3. Update the shared drone store.
// 4. Generate and retain telemetry history.
// 5. Publish simulation events.
// 6. Publish snapshots to dashboard consumers.
// 7. Calculate approximate map scale readings.
// 8. Generate operational voice announcements.
//
// All data is simulated locally.
// This engine does not control physical aircraft.
// ============================================================

// ============================================================
// TYPES
// ============================================================

export interface SimulationMapContext {
  zoom: number;
  latitude: number;
  longitude: number;
}

export interface SimulationScaleReading {
  metersPerPixel: number;
  distanceFor100Pixels: number;
  label: string;
}

export interface SimulationEngineSnapshot {
  running: boolean;
  selectedDrone: Drone | null;
  fleetCount: number;
  airborneCount: number;
  map: SimulationMapContext;
  scale: SimulationScaleReading;
  clock: SimulationClockState;
  updatedAt: number;
}

export type SimulationListener = (snapshot: SimulationEngineSnapshot) => void;

// ============================================================
// CONFIGURATION
// ============================================================

const ENGINE_PUBLISH_INTERVAL = 1000;

const DEFAULT_MAP_CONTEXT: SimulationMapContext = {
  zoom: 12.5,
  latitude: 18.5204,
  longitude: 73.8567,
};

const EARTH_CIRCUMFERENCE = 40075016.686;

// ============================================================
// HELPERS
// ============================================================

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) {
    return "Unavailable";
  }

  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} km`;
  }

  if (meters >= 100) {
    return `${Math.round(meters)} m`;
  }

  return `${meters.toFixed(1)} m`;
}

function getCompassDirection(heading: number): string {
  const directions = [
    "north",
    "north-east",
    "east",
    "south-east",
    "south",
    "south-west",
    "west",
    "north-west",
  ];

  const normalized = ((heading % 360) + 360) % 360;

  return directions[Math.round(normalized / 45) % 8];
}

function formatCoordinate(
  value: number,
  positiveDirection: string,
  negativeDirection: string,
): string {
  const direction = value >= 0 ? positiveDirection : negativeDirection;

  return `${Math.abs(value).toFixed(5)} degrees ${direction}`;
}

function getStatusDescription(status: Drone["status"]): string {
  switch (status) {
    case "IN FLIGHT":
      return "currently in flight";

    case "RETURNING":
      return "returning to its home position";

    case "STANDBY":
      return "on standby";

    case "HOLDING":
      return "holding its current position";

    case "EMERGENCY STOP":
      return "in emergency stop state";

    default:
      return "in an unknown state";
  }
}

function isAirborne(drone: Drone): boolean {
  return (
    drone.status === "IN FLIGHT" ||
    drone.status === "RETURNING" ||
    drone.status === "HOLDING"
  );
}

// ============================================================
// MAP SCALE CALCULATION
// ============================================================

function calculateScale(
  zoom: number,
  latitude: number,
): SimulationScaleReading {
  const safeZoom = clamp(zoom, 0, 22);
  const safeLatitude = clamp(latitude, -85, 85);

  const latitudeRadians = (safeLatitude * Math.PI) / 180;

  const metersPerPixel =
    (EARTH_CIRCUMFERENCE * Math.cos(latitudeRadians)) /
    (256 * Math.pow(2, safeZoom));

  const distanceFor100Pixels = metersPerPixel * 100;

  return {
    metersPerPixel,
    distanceFor100Pixels,
    label: `100 pixels approximately ${formatDistance(distanceFor100Pixels)}`,
  };
}

// ============================================================
// EVENT MAPPING
// ============================================================

interface EventMapping {
  type: SimulationEventType;
  category: SimulationEventCategory;
  severity: SimulationEventSeverity;
}

function mapDroneEvent(event: DroneSimulationEvent): EventMapping {
  switch (event.type) {
    case "DRONE_LANDED":
      return {
        type: "DRONE_LANDED",
        category: "DRONE",
        severity: "SUCCESS",
      };

    case "BATTERY_WARNING":
      return {
        type: "BATTERY_WARNING",
        category: "BATTERY",
        severity: "WARNING",
      };

    case "BATTERY_CRITICAL":
      return {
        type: "BATTERY_CRITICAL",
        category: "BATTERY",
        severity: "CRITICAL",
      };

    case "SIGNAL_WARNING":
      return {
        type: "SIGNAL_WARNING",
        category: "SIGNAL",
        severity: "WARNING",
      };

    case "SIGNAL_LOST":
      return {
        type: "SIGNAL_LOST",
        category: "SIGNAL",
        severity: "CRITICAL",
      };

    case "GPS_WARNING":
      return {
        type: "SYSTEM_WARNING",
        category: "TELEMETRY",
        severity: "WARNING",
      };

    case "TEMPERATURE_WARNING":
      return {
        type: "SYSTEM_WARNING",
        category: "TELEMETRY",
        severity: "WARNING",
      };

    default:
      return {
        type: "CUSTOM",
        category: "SYSTEM",
        severity: "INFO",
      };
  }
}

// ============================================================
// SIMULATION ENGINE
// ============================================================

class SimulationEngine {
  private listeners = new Set<SimulationListener>();

  private publishTimer: ReturnType<typeof setInterval> | null = null;

  private mapContext: SimulationMapContext = {
    ...DEFAULT_MAP_CONTEXT,
  };

  private eventCounter = 0;

  // private lastTelemetrySampleTick = -1;

  private unsubscribeClockTick: (() => void) | null = null;

  private unsubscribeClockState: (() => void) | null = null;

  private snapshot: SimulationEngineSnapshot = {
    running: false,
    selectedDrone: null,
    fleetCount: 0,
    airborneCount: 0,
    map: { ...DEFAULT_MAP_CONTEXT },
    scale: calculateScale(
      DEFAULT_MAP_CONTEXT.zoom,
      DEFAULT_MAP_CONTEXT.latitude,
    ),
    clock: simulationClock.getState(),
    updatedAt: Date.now(),
  };

  constructor() {
    this.unsubscribeClockTick = simulationClock.onTick((tick) => {
      this.handleSimulationTick(tick.deltaTime);
    });

    this.unsubscribeClockState = simulationClock.onStateChange(() => {
      this.refreshSnapshot();
    });

    this.refreshSnapshot();
  }

  // ==========================================================
  // SNAPSHOT
  // ==========================================================

  getSnapshot = (): SimulationEngineSnapshot => {
    return this.snapshot;
  };

  private refreshSnapshot(): void {
    const drones = getAllDronesFromStore();

    const selectedDrone = getSelectedDroneFromStore() ?? null;

    this.snapshot = {
      running: simulationClock.isRunning(),

      selectedDrone,

      fleetCount: drones.length,

      airborneCount: drones.filter(isAirborne).length,

      map: { ...this.mapContext },

      scale: calculateScale(this.mapContext.zoom, this.mapContext.latitude),

      clock: simulationClock.getState(),

      updatedAt: Date.now(),
    };

    this.notifyListeners();
  }

  // ==========================================================
  // SUBSCRIPTIONS
  // ==========================================================

  subscribe = (listener: SimulationListener): (() => void) => {
    this.listeners.add(listener);

    listener(this.snapshot);

    return () => {
      this.listeners.delete(listener);
    };
  };

  private notifyListeners(): void {
    const snapshot = this.snapshot;

    this.listeners.forEach((listener) => {
      try {
        listener(snapshot);
      } catch (error) {
        console.error("PHANTOM CORE subscriber error:", error);
      }
    });
  }

  // ==========================================================
  // START SIMULATION
  // ==========================================================

  start(): void {
    if (simulationClock.isRunning()) {
      return;
    }

    simulationClock.start();

    this.startPublishing();

    this.publishSystemEvent({
      type: "SIMULATION_STARTED",
      category: "SIMULATION",
      severity: "SUCCESS",
      title: "Simulation Started",
      message: "PHANTOM CORE virtual simulation started.",
    });

    this.refreshSnapshot();
  }

  // ==========================================================
  // PAUSE SIMULATION
  // ==========================================================

  pause(): void {
    if (!simulationClock.isRunning()) {
      return;
    }

    simulationClock.pause();

    this.stopPublishing();

    this.publishSystemEvent({
      type: "SIMULATION_PAUSED",
      category: "SIMULATION",
      severity: "WARNING",
      title: "Simulation Paused",
      message: "PHANTOM CORE virtual simulation paused.",
    });

    this.refreshSnapshot();
  }

  // ==========================================================
  // RESUME SIMULATION
  // ==========================================================

  resume(): void {
    if (!simulationClock.isPaused()) {
      return;
    }

    simulationClock.resume();

    this.startPublishing();

    this.publishSystemEvent({
      type: "SIMULATION_RESUMED",
      category: "SIMULATION",
      severity: "SUCCESS",
      title: "Simulation Resumed",
      message: "PHANTOM CORE virtual simulation resumed.",
    });

    this.refreshSnapshot();
  }

  // ==========================================================
  // STOP SIMULATION
  // ==========================================================

  stop(): void {
    if (simulationClock.getStatus() === "STOPPED") {
      return;
    }

    simulationClock.stop();

    this.stopPublishing();

    this.publishSystemEvent({
      type: "SIMULATION_PAUSED",
      category: "SIMULATION",
      severity: "WARNING",
      title: "Simulation Stopped",
      message: "PHANTOM CORE virtual simulation stopped.",
    });

    this.refreshSnapshot();
  }

  // ==========================================================
  // TOGGLE SIMULATION
  // ==========================================================

  toggle(): void {
    if (simulationClock.isRunning()) {
      this.pause();
      return;
    }

    if (simulationClock.isPaused()) {
      this.resume();
      return;
    }

    this.start();
  }

  // ==========================================================
  // RESET SIMULATION
  // ==========================================================

  reset(): void {
    this.stopPublishing();

    simulationClock.reset();

    droneActions.resetStore();

    telemetryHistory.clear();

    // this.lastTelemetrySampleTick = -1;

    this.mapContext = {
      ...DEFAULT_MAP_CONTEXT,
    };

    this.publishSystemEvent({
      type: "SIMULATION_RESET",
      category: "SIMULATION",
      severity: "INFO",
      title: "Simulation Reset",
      message: "PHANTOM CORE virtual simulation was reset.",
    });

    this.refreshSnapshot();
  }

  // ==========================================================
  // SIMULATION SPEED
  // ==========================================================

  setSpeed(speed: SimulationSpeed): void {
    simulationClock.setSpeed(speed);

    this.refreshSnapshot();
  }

  increaseSpeed(): SimulationSpeed {
    const speed = simulationClock.increaseSpeed();

    this.refreshSnapshot();

    return speed;
  }

  decreaseSpeed(): SimulationSpeed {
    const speed = simulationClock.decreaseSpeed();

    this.refreshSnapshot();

    return speed;
  }

  // ==========================================================
  // CENTRAL SIMULATION TICK
  // ==========================================================

  private handleSimulationTick(deltaSeconds: number): void {
    const drones = getAllDronesFromStore();

    if (drones.length === 0) {
      this.refreshSnapshot();
      return;
    }

    const results = drones.map((drone) =>
      simulateDroneStep(drone, {
        deltaSeconds,
        environmentalFactor: 0,
      }),
    );

    // Apply every simulated drone update to the shared store.
    results.forEach((result) => {
      droneActions.updateDrone(result.drone.id, () => result.drone);

      // Save generated telemetry history.
      telemetryHistory.add(result.drone);

      // Publish events generated by the simulator.
      result.events.forEach((event) => {
        this.publishDroneEvent(event);
      });
    });

    this.refreshSnapshot();
  }

  // ==========================================================
  // EVENT PUBLISHING
  // ==========================================================

  private createEventId(): string {
    this.eventCounter += 1;

    return `PC-EVT-${Date.now()}-${this.eventCounter}`;
  }

  private publishSystemEvent(event: {
    type: SimulationEventType;
    category: SimulationEventCategory;
    severity: SimulationEventSeverity;
    title: string;
    message: string;
  }): void {
    const payload: SimulationEvent = {
      id: this.createEventId(),
      type: event.type,
      category: event.category,
      severity: event.severity,
      title: event.title,
      message: event.message,
      timestamp: Date.now(),
      source: "SIMULATION_ENGINE",
    };

    eventBus.emit(payload);
  }

  private publishDroneEvent(event: DroneSimulationEvent): void {
    const mapping = mapDroneEvent(event);

    const payload: SimulationEvent = {
      id: this.createEventId(),
      type: mapping.type,
      category: mapping.category,
      severity: mapping.severity,
      title: event.type.replaceAll("_", " "),
      message: event.message,
      timestamp: event.timestamp,
      droneId: event.droneId,
      metadata: {
        originalType: event.type,
      },
      source: "DRONE_SIMULATOR",
    };

    eventBus.emit(payload);
  }

  // ==========================================================
  // PERIODIC SNAPSHOT PUBLISHING
  // ==========================================================

  private startPublishing(): void {
    this.stopPublishing();

    this.publishTimer = setInterval(() => {
      this.refreshSnapshot();
    }, ENGINE_PUBLISH_INTERVAL);
  }

  private stopPublishing(): void {
    if (this.publishTimer !== null) {
      clearInterval(this.publishTimer);
      this.publishTimer = null;
    }
  }

  // ==========================================================
  // MAP CONTEXT
  // ==========================================================

  updateMapContext(context: Partial<SimulationMapContext>): void {
    this.mapContext = {
      ...this.mapContext,
      ...context,
    };

    this.mapContext.zoom = clamp(this.mapContext.zoom, 0, 22);

    this.mapContext.latitude = clamp(this.mapContext.latitude, -85, 85);

    if (!Number.isFinite(this.mapContext.longitude)) {
      this.mapContext.longitude = DEFAULT_MAP_CONTEXT.longitude;
    }

    this.mapContext.longitude = clamp(this.mapContext.longitude, -180, 180);

    this.refreshSnapshot();
  }

  getMapContext(): SimulationMapContext {
    return { ...this.mapContext };
  }

  getScaleReading(): SimulationScaleReading {
    return calculateScale(this.mapContext.zoom, this.mapContext.latitude);
  }

  // ==========================================================
  // SELECTED DRONE
  // ==========================================================

  getSelectedDrone(): Drone | null {
    return getSelectedDroneFromStore() ?? null;
  }

  getFleet(): Drone[] {
    return [...getAllDronesFromStore()];
  }

  // ==========================================================
  // TELEMETRY
  // ==========================================================

  getSelectedTelemetry() {
    const drone = this.getSelectedDrone();

    if (!drone) {
      return null;
    }

    return generateDroneTelemetry(drone);
  }

  // ==========================================================
  // VOICE ASSISTANT — TELEMETRY NARRATION
  // ==========================================================

  getTelemetryAnnouncement(): string {
    const drone = this.getSelectedDrone();

    if (!drone) {
      return (
        "PHANTOM CORE reporting. " +
        "No virtual aircraft is currently selected."
      );
    }

    const direction = getCompassDirection(drone.heading);

    const latitude = formatCoordinate(drone.coordinates[1], "north", "south");

    const longitude = formatCoordinate(drone.coordinates[0], "east", "west");

    return [
      `${drone.name}, unit ${drone.id}.`,
      `Status: ${getStatusDescription(drone.status)}.`,
      `Altitude ${drone.altitude.toFixed(1)} meters.`,
      `Ground speed ${drone.speed.toFixed(1)} meters per second.`,
      `Heading ${drone.heading.toFixed(0)} degrees, ${direction}.`,
      `Battery ${drone.battery.toFixed(0)} percent.`,
      `Signal strength ${drone.signal.toFixed(0)} percent.`,
      `GPS satellites ${drone.gpsSatellites}.`,
      `Current position: ${latitude}, ${longitude}.`,
    ].join(" ");
  }

  // ==========================================================
  // VOICE ASSISTANT — MAP NARRATION
  // ==========================================================

  getMapAnnouncement(): string {
    const drone = this.getSelectedDrone();

    const scale = this.getScaleReading();

    const zoomDescription =
      this.mapContext.zoom >= 16
        ? "close inspection view"
        : this.mapContext.zoom >= 12
          ? "area monitoring view"
          : this.mapContext.zoom >= 8
            ? "regional monitoring view"
            : "wide area overview";

    const selectedPosition = drone
      ? `Selected unit ${drone.id} is at ${formatCoordinate(
          drone.coordinates[1],
          "north",
          "south",
        )}, ${formatCoordinate(drone.coordinates[0], "east", "west")}.`
      : "No virtual unit is selected.";

    return [
      "Map update.",
      `Zoom level ${this.mapContext.zoom.toFixed(1)}.`,
      `${zoomDescription}.`,
      `Approximate map resolution: ${scale.metersPerPixel.toFixed(2)} meters per pixel.`,
      `Scale reading: ${scale.label}.`,
      selectedPosition,
    ].join(" ");
  }

  // ==========================================================
  // VOICE ASSISTANT — OPERATIONAL SUMMARY
  // ==========================================================

  getOperationalAnnouncement(): string {
    const drone = this.getSelectedDrone();

    if (!drone) {
      return (
        "PHANTOM CORE simulation is ready. " +
        "Select a virtual unit to begin monitoring."
      );
    }

    const scale = this.getScaleReading();

    const telemetry = generateDroneTelemetry(drone);

    const healthAnnouncement =
      telemetry.health.criticalIssues.length > 0
        ? `Critical alerts: ${telemetry.health.criticalIssues.join(", ")}.`
        : telemetry.health.warnings.length > 0
          ? `Warnings: ${telemetry.health.warnings.join(", ")}.`
          : "No active telemetry warnings.";

    return [
      "PHANTOM CORE operational update.",
      `${drone.id} is ${getStatusDescription(drone.status)}.`,
      `Altitude ${drone.altitude.toFixed(0)} meters.`,
      `Speed ${drone.speed.toFixed(1)} meters per second.`,
      `Heading ${getCompassDirection(drone.heading)}.`,
      `Battery remaining ${drone.battery.toFixed(0)} percent.`,
      `Signal strength ${drone.signal.toFixed(0)} percent.`,
      `Overall simulated health ${telemetry.health.score} percent.`,
      healthAnnouncement,
      `Map zoom ${this.mapContext.zoom.toFixed(1)}.`,
      `Current map scale: ${scale.label}.`,
    ].join(" ");
  }

  // ==========================================================
  // CLOCK INFORMATION
  // ==========================================================

  getClockState(): SimulationClockState {
    return simulationClock.getState();
  }

  getElapsedTime(): number {
    return simulationClock.getElapsedTime();
  }

  getFormattedElapsedTime(): string {
    return simulationClock.getFormattedElapsedTime();
  }

  // ==========================================================
  // CLEANUP
  // ==========================================================

  destroy(): void {
    this.stopPublishing();

    this.unsubscribeClockTick?.();
    this.unsubscribeClockState?.();

    this.unsubscribeClockTick = null;
    this.unsubscribeClockState = null;

    this.listeners.clear();
  }
}

// ============================================================
// SINGLETON INSTANCE
// ============================================================

export const simulationEngine = new SimulationEngine();

// ============================================================
// CONVENIENCE EXPORTS
// ============================================================

export const startSimulation = (): void => {
  simulationEngine.start();
};

export const pauseSimulation = (): void => {
  simulationEngine.pause();
};

export const resumeSimulation = (): void => {
  simulationEngine.resume();
};

export const stopSimulation = (): void => {
  simulationEngine.stop();
};

export const toggleSimulation = (): void => {
  simulationEngine.toggle();
};

export const resetSimulation = (): void => {
  simulationEngine.reset();
};

export const setSimulationSpeed = (speed: SimulationSpeed): void => {
  simulationEngine.setSpeed(speed);
};

export const increaseSimulationSpeed = (): SimulationSpeed => {
  return simulationEngine.increaseSpeed();
};

export const decreaseSimulationSpeed = (): SimulationSpeed => {
  return simulationEngine.decreaseSpeed();
};

export const getSimulationSnapshot = (): SimulationEngineSnapshot => {
  return simulationEngine.getSnapshot();
};

export const subscribeToSimulation = (
  listener: SimulationListener,
): (() => void) => {
  return simulationEngine.subscribe(listener);
};
