import { useSyncExternalStore } from "react";

// ============================================
// TYPES
// ============================================

export type DroneStatus =
  | "IN FLIGHT"
  | "STANDBY"
  | "RETURNING"
  | "HOLDING"
  | "EMERGENCY STOP";

export type FlightMode = "MANUAL" | "AUTO" | "HOLD" | "RETURN TO BASE";

export type DroneCommand =
  | "TAKEOFF"
  | "LAND"
  | "RETURN"
  | "HOLD"
  | "RESUME"
  | "EMERGENCY STOP";

export type EventSeverity = "INFO" | "WARNING" | "CRITICAL" | "SUCCESS";

export interface Drone {
  id: string;
  name: string;
  model: string;

  status: DroneStatus;
  flightMode: FlightMode;

  // [longitude, latitude]
  coordinates: [number, number];

  homeCoordinates: [number, number];

  altitude: number;
  speed: number;
  heading: number;
  verticalSpeed: number;

  battery: number;
  signal: number;
  temperature: number;
  gpsSatellites: number;

  cameraConnected: boolean;
  isRecording: boolean;

  createdAt: number;
  updatedAt: number;
}

export interface DroneEvent {
  id: string;
  droneId: string | null;
  title: string;
  description: string;
  severity: EventSeverity;
  timestamp: number;
}

export interface DroneStoreState {
  drones: Drone[];
  selectedDroneId: string | null;

  events: DroneEvent[];

  simulationRunning: boolean;
  lastUpdated: number;
}

// ============================================
// CONFIGURATION
// ============================================

const SIMULATION_INTERVAL = 1500;
const MAX_EVENTS = 100;

const DEFAULT_HOME: [number, number] = [73.8567, 18.5204];

const now = () => Date.now();

const createDrone = (drone: Omit<Drone, "createdAt" | "updatedAt">): Drone => ({
  ...drone,
  createdAt: now(),
  updatedAt: now(),
});

// ============================================
// INITIAL FLEET
// ============================================

const initialDrones: Drone[] = [
  createDrone({
    id: "PC-001",
    name: "PHANTOM ALPHA",
    model: "PHANTOM X1",

    status: "IN FLIGHT",
    flightMode: "AUTO",

    coordinates: [73.8567, 18.5204],
    homeCoordinates: DEFAULT_HOME,

    altitude: 120,
    speed: 12.4,
    heading: 85,
    verticalSpeed: 0.4,

    battery: 92,
    signal: 98,
    temperature: 34,
    gpsSatellites: 14,

    cameraConnected: true,
    isRecording: false,
  }),

  createDrone({
    id: "PC-002",
    name: "PHANTOM BRAVO",
    model: "PHANTOM X1",

    status: "IN FLIGHT",
    flightMode: "MANUAL",

    coordinates: [73.868, 18.527],
    homeCoordinates: DEFAULT_HOME,

    altitude: 85,
    speed: 9.8,
    heading: 140,
    verticalSpeed: 0.2,

    battery: 78,
    signal: 94,
    temperature: 32,
    gpsSatellites: 12,

    cameraConnected: true,
    isRecording: false,
  }),

  createDrone({
    id: "PC-003",
    name: "PHANTOM CHARLIE",
    model: "PHANTOM X2",

    status: "STANDBY",
    flightMode: "MANUAL",

    coordinates: [73.843, 18.512],
    homeCoordinates: [73.843, 18.512],

    altitude: 0,
    speed: 0,
    heading: 0,
    verticalSpeed: 0,

    battery: 96,
    signal: 100,
    temperature: 29,
    gpsSatellites: 16,

    cameraConnected: false,
    isRecording: false,
  }),

  createDrone({
    id: "PC-004",
    name: "PHANTOM DELTA",
    model: "PHANTOM X1",

    status: "RETURNING",
    flightMode: "RETURN TO BASE",

    coordinates: [73.879, 18.513],
    homeCoordinates: DEFAULT_HOME,

    altitude: 45,
    speed: 7.2,
    heading: 270,
    verticalSpeed: -0.2,

    battery: 42,
    signal: 72,
    temperature: 38,
    gpsSatellites: 10,

    cameraConnected: true,
    isRecording: false,
  }),
];

// ============================================
// INITIAL EVENTS
// ============================================

const initialEvents: DroneEvent[] = [
  {
    id: "EVT-1001",
    droneId: "PC-001",
    title: "UNIT INITIALIZED",
    description: "PHANTOM ALPHA simulation initialized.",
    severity: "SUCCESS",
    timestamp: now(),
  },
  {
    id: "EVT-1002",
    droneId: "PC-002",
    title: "FLIGHT ACTIVE",
    description: "PHANTOM BRAVO is in simulated flight.",
    severity: "INFO",
    timestamp: now() - 30000,
  },
  {
    id: "EVT-1003",
    droneId: "PC-004",
    title: "LOW BATTERY MONITOR",
    description: "PHANTOM DELTA battery is below 50%.",
    severity: "WARNING",
    timestamp: now() - 60000,
  },
];

// ============================================
// STORE STATE
// ============================================

const initialState: DroneStoreState = {
  drones: initialDrones,
  selectedDroneId: "PC-001",
  events: initialEvents,
  simulationRunning: false,
  lastUpdated: now(),
};

let state: DroneStoreState = initialState;

const listeners = new Set<() => void>();

let simulationTimer: ReturnType<typeof setInterval> | null = null;

// ============================================
// SUBSCRIPTION SYSTEM
// ============================================

const emitChange = () => {
  listeners.forEach((listener) => listener());
};

const setState = (
  updater:
    | Partial<DroneStoreState>
    | ((current: DroneStoreState) => Partial<DroneStoreState>),
) => {
  const changes = typeof updater === "function" ? updater(state) : updater;

  state = {
    ...state,
    ...changes,
    lastUpdated: now(),
  };

  emitChange();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => state;

// ============================================
// INTERNAL HELPERS
// ============================================

const createEvent = (
  droneId: string | null,
  title: string,
  description: string,
  severity: EventSeverity = "INFO",
): DroneEvent => ({
  id: `EVT-${now()}-${Math.random().toString(36).slice(2, 7)}`,
  droneId,
  title,
  description,
  severity,
  timestamp: now(),
});

const appendEvent = (event: DroneEvent) => {
  setState((current) => ({
    events: [event, ...current.events].slice(0, MAX_EVENTS),
  }));
};

const updateDrone = (droneId: string, updater: (drone: Drone) => Drone) => {
  setState((current) => ({
    drones: current.drones.map((drone) =>
      drone.id === droneId
        ? {
            ...updater(drone),
            updatedAt: now(),
          }
        : drone,
    ),
  }));
};

const normalizeHeading = (heading: number) => ((heading % 360) + 360) % 360;

const randomBetween = (min: number, max: number) =>
  min + Math.random() * (max - min);

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// ============================================
// GEO HELPERS
// ============================================

const calculateDistance = (start: [number, number], end: [number, number]) => {
  const latitudeDifference = (end[1] - start[1]) * 111320;

  const longitudeDifference =
    (end[0] - start[0]) * 111320 * Math.cos((start[1] * Math.PI) / 180);

  return Math.sqrt(latitudeDifference ** 2 + longitudeDifference ** 2);
};

const calculateBearing = (start: [number, number], end: [number, number]) => {
  const lat1 = (start[1] * Math.PI) / 180;
  const lat2 = (end[1] * Math.PI) / 180;
  const longitudeDifference = ((end[0] - start[0]) * Math.PI) / 180;

  const y = Math.sin(longitudeDifference) * Math.cos(lat2);

  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(longitudeDifference);

  return normalizeHeading((Math.atan2(y, x) * 180) / Math.PI);
};

// ============================================
// DRONE ACTIONS
// ============================================

const selectDrone = (droneId: string) => {
  const exists = state.drones.some((drone) => drone.id === droneId);

  if (!exists) return;

  setState({
    selectedDroneId: droneId,
  });
};

const getDrone = (droneId: string) =>
  state.drones.find((drone) => drone.id === droneId) ?? null;

const getSelectedDrone = () =>
  state.drones.find((drone) => drone.id === state.selectedDroneId) ?? null;

// ============================================
// TELEMETRY UPDATE
// ============================================

const updateTelemetry = (
  droneId: string,
  updates: Partial<
    Pick<
      Drone,
      | "altitude"
      | "speed"
      | "heading"
      | "verticalSpeed"
      | "battery"
      | "signal"
      | "temperature"
      | "gpsSatellites"
      | "coordinates"
    >
  >,
) => {
  const drone = getDrone(droneId);

  if (!drone) return;

  updateDrone(droneId, (current) => ({
    ...current,
    ...updates,
    heading:
      updates.heading !== undefined
        ? normalizeHeading(updates.heading)
        : current.heading,
    battery:
      updates.battery !== undefined
        ? clamp(updates.battery, 0, 100)
        : current.battery,
    signal:
      updates.signal !== undefined
        ? clamp(updates.signal, 0, 100)
        : current.signal,
  }));
};

// ============================================
// FLIGHT COMMANDS
// ============================================

const executeCommand = (droneId: string, command: DroneCommand) => {
  const drone = getDrone(droneId);

  if (!drone) return;

  switch (command) {
    case "TAKEOFF": {
      if (
        drone.status === "IN FLIGHT" ||
        drone.status === "RETURNING" ||
        drone.status === "EMERGENCY STOP"
      ) {
        return;
      }

      updateDrone(droneId, (current) => ({
        ...current,
        status: "IN FLIGHT",
        flightMode: "MANUAL",
        altitude: Math.max(current.altitude, 20),
        speed: 4,
        verticalSpeed: 1.5,
      }));

      appendEvent(
        createEvent(
          droneId,
          "SIMULATED TAKEOFF",
          `${drone.name} entered simulated flight.`,
          "SUCCESS",
        ),
      );

      break;
    }

    case "LAND": {
      if (drone.status === "STANDBY" || drone.status === "EMERGENCY STOP") {
        return;
      }

      updateDrone(droneId, (current) => ({
        ...current,
        status: "STANDBY",
        flightMode: "MANUAL",
        altitude: 0,
        speed: 0,
        verticalSpeed: 0,
        isRecording: false,
      }));

      appendEvent(
        createEvent(
          droneId,
          "SIMULATED LANDING",
          `${drone.name} has been marked as grounded.`,
          "SUCCESS",
        ),
      );

      break;
    }

    case "RETURN": {
      if (drone.status === "STANDBY" || drone.status === "EMERGENCY STOP") {
        return;
      }

      const heading = calculateBearing(
        drone.coordinates,
        drone.homeCoordinates,
      );

      updateDrone(droneId, (current) => ({
        ...current,
        status: "RETURNING",
        flightMode: "RETURN TO BASE",
        heading,
        speed: Math.max(current.speed, 5),
        verticalSpeed: 0,
      }));

      appendEvent(
        createEvent(
          droneId,
          "RETURN TO BASE",
          `${drone.name} entered simulated return mode.`,
          "WARNING",
        ),
      );

      break;
    }

    case "HOLD": {
      if (drone.status === "STANDBY" || drone.status === "EMERGENCY STOP") {
        return;
      }

      updateDrone(droneId, (current) => ({
        ...current,
        status: "HOLDING",
        flightMode: "HOLD",
        speed: 0,
        verticalSpeed: 0,
      }));

      appendEvent(
        createEvent(
          droneId,
          "POSITION HOLD",
          `${drone.name} entered simulated hold mode.`,
          "INFO",
        ),
      );

      break;
    }

    case "RESUME": {
      if (drone.status !== "HOLDING") return;

      updateDrone(droneId, (current) => ({
        ...current,
        status: "IN FLIGHT",
        flightMode: "MANUAL",
        speed: 5,
      }));

      appendEvent(
        createEvent(
          droneId,
          "FLIGHT RESUMED",
          `${drone.name} resumed simulated flight.`,
          "SUCCESS",
        ),
      );

      break;
    }

    case "EMERGENCY STOP": {
      if (drone.status === "EMERGENCY STOP") return;

      updateDrone(droneId, (current) => ({
        ...current,
        status: "EMERGENCY STOP",
        speed: 0,
        verticalSpeed: 0,
        flightMode: "HOLD",
        isRecording: false,
      }));

      appendEvent(
        createEvent(
          droneId,
          "SIMULATED EMERGENCY STOP",
          `${drone.name} simulation commands have been stopped.`,
          "CRITICAL",
        ),
      );

      break;
    }
  }
};

// ============================================
// FLIGHT PARAMETER CONTROLS
// ============================================

const setAltitude = (droneId: string, altitude: number) => {
  const drone = getDrone(droneId);

  if (!drone || drone.status === "STANDBY") return;
  if (drone.status === "EMERGENCY STOP") return;

  updateDrone(droneId, (current) => ({
    ...current,
    altitude: clamp(altitude, 0, 120),
  }));
};

const setSpeed = (droneId: string, speed: number) => {
  const drone = getDrone(droneId);

  if (!drone || drone.status === "STANDBY") return;
  if (drone.status === "EMERGENCY STOP") return;
  if (drone.status === "HOLDING") return;

  updateDrone(droneId, (current) => ({
    ...current,
    speed: clamp(speed, 0, 20),
  }));
};

const setHeading = (droneId: string, heading: number) => {
  const drone = getDrone(droneId);

  if (!drone || drone.status === "STANDBY") return;
  if (drone.status === "EMERGENCY STOP") return;

  updateDrone(droneId, (current) => ({
    ...current,
    heading: normalizeHeading(heading),
  }));
};

// ============================================
// CAMERA ACTIONS
// ============================================

const setCameraConnected = (droneId: string, connected: boolean) => {
  const drone = getDrone(droneId);

  if (!drone) return;

  updateDrone(droneId, (current) => ({
    ...current,
    cameraConnected: connected,
    isRecording: connected ? current.isRecording : false,
  }));

  appendEvent(
    createEvent(
      droneId,
      connected ? "CAMERA CONNECTED" : "CAMERA DISCONNECTED",
      `${drone.name} camera ${connected ? "connected" : "disconnected"} in simulation.`,
      connected ? "SUCCESS" : "WARNING",
    ),
  );
};

const setRecording = (droneId: string, recording: boolean) => {
  const drone = getDrone(droneId);

  if (!drone || !drone.cameraConnected) return;

  updateDrone(droneId, (current) => ({
    ...current,
    isRecording: recording,
  }));

  appendEvent(
    createEvent(
      droneId,
      recording ? "RECORDING STARTED" : "RECORDING STOPPED",
      `${drone.name} camera recording ${recording ? "started" : "stopped"} in simulation.`,
      "INFO",
    ),
  );
};

// ============================================
// SIMULATION ENGINE
// ============================================

const simulateDrone = (drone: Drone): Drone => {
  if (
    drone.status === "STANDBY" ||
    drone.status === "HOLDING" ||
    drone.status === "EMERGENCY STOP"
  ) {
    return {
      ...drone,
      signal: clamp(drone.signal + randomBetween(-1, 1), 50, 100),
      temperature: clamp(drone.temperature + randomBetween(-0.3, 0.3), 20, 65),
      gpsSatellites: Math.round(randomBetween(9, 18)),
      updatedAt: now(),
    };
  }

  let heading = drone.heading;
  let speed = drone.speed;
  let altitude = drone.altitude;
  let verticalSpeed = drone.verticalSpeed;
  //   let status = drone.status;
  let status: DroneStatus = drone.status;

  // Simulated return-to-home movement.
  if (status === "RETURNING") {
    const distance = calculateDistance(
      drone.coordinates,
      drone.homeCoordinates,
    );

    heading = calculateBearing(drone.coordinates, drone.homeCoordinates);

    speed = 7;

    if (distance < 12) {
      return {
        ...drone,
        coordinates: [...drone.homeCoordinates],
        status: "STANDBY",
        flightMode: "MANUAL",
        altitude: 0,
        speed: 0,
        verticalSpeed: 0,
        updatedAt: now(),
      };
    }
  }

  // Convert heading and speed into a small map movement.
  const headingRadians = (heading * Math.PI) / 180;
  const distanceMeters = speed * (SIMULATION_INTERVAL / 1000);

  const latitudeOffset = (Math.cos(headingRadians) * distanceMeters) / 111320;

  const longitudeOffset =
    (Math.sin(headingRadians) * distanceMeters) /
    (111320 * Math.cos((drone.coordinates[1] * Math.PI) / 180));

  const coordinates: [number, number] = [
    drone.coordinates[0] + longitudeOffset,
    drone.coordinates[1] + latitudeOffset,
  ];

  const battery = clamp(drone.battery - randomBetween(0.005, 0.02), 0, 100);

  // Keep this simulation deterministic enough for a dashboard demo.
  if (battery <= 0) {
    status = "STANDBY";
    speed = 0;
    altitude = 0;
    verticalSpeed = 0;
  }

  return {
    ...drone,
    status,
    coordinates,
    heading,
    speed,
    altitude,
    verticalSpeed,
    battery,
    signal: clamp(drone.signal + randomBetween(-1.5, 1.5), 45, 100),
    temperature: clamp(drone.temperature + randomBetween(-0.4, 0.4), 20, 65),
    gpsSatellites: Math.round(randomBetween(9, 18)),
    updatedAt: now(),
  };
};

const simulationTick = () => {
  const previousDrones = state.drones;

  const updatedDrones = previousDrones.map(simulateDrone);

  const generatedEvents: DroneEvent[] = [];

  updatedDrones.forEach((drone, index) => {
    const previous = previousDrones[index];

    if (previous.status === "RETURNING" && drone.status === "STANDBY") {
      generatedEvents.push(
        createEvent(
          drone.id,
          "RETURN COMPLETED",
          `${drone.name} reached its simulated home position.`,
          "SUCCESS",
        ),
      );
    }

    if (previous.battery > 20 && drone.battery <= 20) {
      generatedEvents.push(
        createEvent(
          drone.id,
          "BATTERY CRITICAL",
          `${drone.name} battery dropped below 20%.`,
          "CRITICAL",
        ),
      );
    }

    if (previous.signal >= 50 && drone.signal < 50) {
      generatedEvents.push(
        createEvent(
          drone.id,
          "SIGNAL WARNING",
          `${drone.name} signal strength is low.`,
          "WARNING",
        ),
      );
    }
  });

  setState((current) => ({
    drones: updatedDrones,
    events: [...generatedEvents, ...current.events].slice(0, MAX_EVENTS),
  }));
};

// ============================================
// SIMULATION CONTROLS
// ============================================

const startSimulation = () => {
  if (simulationTimer) return;

  setState({
    simulationRunning: true,
  });

  appendEvent(
    createEvent(
      null,
      "SIMULATION STARTED",
      "Virtual fleet simulation started.",
      "SUCCESS",
    ),
  );

  simulationTimer = setInterval(simulationTick, SIMULATION_INTERVAL);
};

const stopSimulation = () => {
  if (simulationTimer) {
    clearInterval(simulationTimer);
    simulationTimer = null;
  }

  setState({
    simulationRunning: false,
  });

  appendEvent(
    createEvent(
      null,
      "SIMULATION PAUSED",
      "Virtual fleet simulation paused.",
      "WARNING",
    ),
  );
};

const toggleSimulation = () => {
  if (state.simulationRunning) {
    stopSimulation();
  } else {
    startSimulation();
  }
};

// ============================================
// EVENT ACTIONS
// ============================================

const clearEvents = () => {
  setState({
    events: [],
  });
};

const addEvent = (
  droneId: string | null,
  title: string,
  description: string,
  severity: EventSeverity = "INFO",
) => {
  appendEvent(createEvent(droneId, title, description, severity));
};

// ============================================
// RESET STORE
// ============================================

const resetStore = () => {
  if (simulationTimer) {
    clearInterval(simulationTimer);
    simulationTimer = null;
  }

  state = {
    drones: initialDrones.map((drone) => ({
      ...drone,
      coordinates: [...drone.coordinates],
      homeCoordinates: [...drone.homeCoordinates],
      updatedAt: now(),
    })),
    selectedDroneId: "PC-001",
    events: [...initialEvents],
    simulationRunning: false,
    lastUpdated: now(),
  };

  emitChange();
};

// ============================================
// PUBLIC ACTIONS
// ============================================

export const droneActions = {
  selectDrone,
  getDrone,
  getSelectedDrone,

  updateDrone,
  updateTelemetry,

  executeCommand,

  setAltitude,
  setSpeed,
  setHeading,

  setCameraConnected,
  setRecording,

  startSimulation,
  stopSimulation,
  toggleSimulation,

  clearEvents,
  addEvent,

  resetStore,
};

// ============================================
// SIMULATION STORE HELPERS
// ============================================

export function getAllDronesFromStore(): Drone[] {
  return getSnapshot().drones;
}

// ============================================
// REACT HOOK
// ============================================

export function useDroneStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

// ============================================
// SELECTOR HELPERS
// ============================================

export function getDroneById(droneId: string) {
  return getDrone(droneId);
}

export function getSelectedDroneFromStore() {
  return getSelectedDrone();
}

export function getFleetStatistics() {
  const drones = state.drones;

  return {
    total: drones.length,

    inFlight: drones.filter((drone) => drone.status === "IN FLIGHT").length,

    returning: drones.filter((drone) => drone.status === "RETURNING").length,

    standby: drones.filter((drone) => drone.status === "STANDBY").length,

    holding: drones.filter((drone) => drone.status === "HOLDING").length,

    emergency: drones.filter((drone) => drone.status === "EMERGENCY STOP")
      .length,

    averageBattery:
      drones.length > 0
        ? Math.round(
            drones.reduce((total, drone) => total + drone.battery, 0) /
              drones.length,
          )
        : 0,
  };
}
