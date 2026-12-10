import type { Drone, DroneStatus } from "../../store/drone.store";

// ============================================
// EVENT SEVERITY
// ============================================

export type SimulationEventSeverity =
  | "INFO"
  | "SUCCESS"
  | "WARNING"
  | "CRITICAL";

// ============================================
// EVENT CATEGORY
// ============================================

export type SimulationEventCategory =
  | "SYSTEM"
  | "DRONE"
  | "TELEMETRY"
  | "NAVIGATION"
  | "BATTERY"
  | "SIGNAL"
  | "CAMERA"
  | "MISSION"
  | "SIMULATION"
  | "ASSISTANT";

// ============================================
// EVENT TYPE
// ============================================

export type SimulationEventType =
  | "SIMULATION_STARTED"
  | "SIMULATION_PAUSED"
  | "SIMULATION_RESUMED"
  | "SIMULATION_RESET"
  | "DRONE_TAKEOFF"
  | "DRONE_LANDED"
  | "DRONE_RETURNING"
  | "DRONE_HOLDING"
  | "DRONE_EMERGENCY_STOP"
  | "DRONE_STATUS_CHANGED"
  | "POSITION_UPDATED"
  | "ALTITUDE_UPDATED"
  | "SPEED_UPDATED"
  | "HEADING_UPDATED"
  | "BATTERY_WARNING"
  | "BATTERY_CRITICAL"
  | "SIGNAL_WARNING"
  | "SIGNAL_LOST"
  | "CAMERA_CONNECTED"
  | "CAMERA_DISCONNECTED"
  | "RECORDING_STARTED"
  | "RECORDING_STOPPED"
  | "GEOFENCE_WARNING"
  | "SYSTEM_WARNING"
  | "SYSTEM_ERROR"
  | "SYSTEM_RECOVERED"
  | "ASSISTANT_ANNOUNCEMENT"
  | "CUSTOM";

// ============================================
// BASE SIMULATION EVENT
// ============================================

export interface SimulationEvent {
  id: string;

  type: SimulationEventType;

  category: SimulationEventCategory;

  severity: SimulationEventSeverity;

  title: string;

  message: string;

  timestamp: number;

  droneId?: string;

  metadata?: Record<string, unknown>;

  source: "SIMULATION_ENGINE" | "DRONE_SIMULATOR" | "USER" | "SYSTEM";
}

// ============================================
// TELEMETRY EVENT
// ============================================

export interface TelemetryUpdateEvent extends SimulationEvent {
  type:
    | "POSITION_UPDATED"
    | "ALTITUDE_UPDATED"
    | "SPEED_UPDATED"
    | "HEADING_UPDATED";

  category: "TELEMETRY" | "NAVIGATION";

  droneId: string;

  telemetry: {
    latitude: number;
    longitude: number;
    altitude: number;
    speed: number;
    heading: number;
    verticalSpeed: number;
    battery: number;
    signal: number;
    temperature: number;
    gpsSatellites: number;
  };
}

// ============================================
// DRONE STATUS EVENT
// ============================================

export interface DroneStatusEvent extends SimulationEvent {
  type: "DRONE_STATUS_CHANGED";

  category: "DRONE";

  droneId: string;

  previousStatus: DroneStatus;

  currentStatus: DroneStatus;
}

// ============================================
// BATTERY EVENT
// ============================================

export interface BatteryEvent extends SimulationEvent {
  type: "BATTERY_WARNING" | "BATTERY_CRITICAL";

  category: "BATTERY";

  droneId: string;

  batteryLevel: number;
}

// ============================================
// SIGNAL EVENT
// ============================================

export interface SignalEvent extends SimulationEvent {
  type: "SIGNAL_WARNING" | "SIGNAL_LOST";

  category: "SIGNAL";

  droneId: string;

  signalStrength: number;
}

// ============================================
// ASSISTANT ANNOUNCEMENT EVENT
// ============================================

export interface AssistantAnnouncementEvent extends SimulationEvent {
  type: "ASSISTANT_ANNOUNCEMENT";

  category: "ASSISTANT";

  announcement: {
    text: string;
    priority: "LOW" | "NORMAL" | "HIGH";
    voiceEnabled: boolean;
    repeatable: boolean;
  };
}

// ============================================
// SIMULATION EVENT UNION
// ============================================

export type SimulationEventPayload =
  | TelemetryUpdateEvent
  | DroneStatusEvent
  | BatteryEvent
  | SignalEvent
  | AssistantAnnouncementEvent
  | SimulationEvent;

// ============================================
// SIMULATION SNAPSHOT
// ============================================

export interface SimulationSnapshot {
  timestamp: number;

  elapsedTime: number;

  tick: number;

  running: boolean;

  fleet: {
    total: number;
    inFlight: number;
    standby: number;
    returning: number;
    holding: number;
    emergency: number;
  };

  averages: {
    altitude: number;
    speed: number;
    battery: number;
    signal: number;
  };

  drones: Drone[];
}

// ============================================
// SIMULATION ENGINE CONFIGURATION
// ============================================

export interface SimulationConfig {
  tickRate: number;

  telemetryInterval: number;

  eventInterval: number;

  enableRandomTelemetry: boolean;

  enablePositionMovement: boolean;

  enableBatteryDrain: boolean;

  enableSignalVariation: boolean;

  enableEnvironmentalVariation: boolean;

  enableAssistantAnnouncements: boolean;

  announcementInterval: number;

  maximumAltitude: number;

  maximumSpeed: number;

  batteryDrainRate: number;

  signalVariationRange: number;

  temperatureVariationRange: number;
}

// ============================================
// SIMULATION ENGINE STATUS
// ============================================

export type SimulationEngineStatus =
  | "IDLE"
  | "STARTING"
  | "RUNNING"
  | "PAUSED"
  | "STOPPING"
  | "STOPPED"
  | "ERROR";

// ============================================
// SIMULATION CLOCK STATE
// ============================================

export interface SimulationClockState {
  running: boolean;

  elapsedTime: number;

  tick: number;

  lastTickAt: number | null;

  startedAt: number | null;

  pausedAt: number | null;
}

// ============================================
// EVENT LISTENER
// ============================================

export type SimulationEventListener = (event: SimulationEventPayload) => void;

// ============================================
// EVENT CREATOR INPUT
// ============================================

export interface CreateSimulationEventInput {
  type: SimulationEventType;

  category: SimulationEventCategory;

  severity: SimulationEventSeverity;

  title: string;

  message: string;

  droneId?: string;

  metadata?: Record<string, unknown>;

  source?: SimulationEvent["source"];
}

// ============================================
// EVENT FILTER
// ============================================

export interface SimulationEventFilter {
  category?: SimulationEventCategory;

  severity?: SimulationEventSeverity;

  type?: SimulationEventType;

  droneId?: string;

  from?: number;

  to?: number;

  search?: string;
}
