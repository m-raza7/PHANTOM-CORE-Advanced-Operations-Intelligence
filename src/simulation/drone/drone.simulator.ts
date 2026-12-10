import type { Drone, DroneStatus } from "../../store/drone.store";

import {
  calculateDistance,
  calculateBearing,
  calculateNewPosition,
  calculateHeadingChange,
  calculateSpeedChange,
} from "./drone.physics";

// ============================================
// CONFIGURATION
// ============================================

export const DRONE_SIMULATION_CONFIG = {
  maxAltitude: 500,
  maxSpeed: 25,
  minSpeed: 0,

  minBattery: 0,
  maxBattery: 100,

  minSignal: 0,
  maxSignal: 100,

  minGpsSatellites: 4,
  maxGpsSatellites: 16,

  landingDistanceMeters: 8,
  landingAltitudeMeters: 1,

  batteryDrainPerSecond: 0.0015,
  standbyBatteryDrainPerSecond: 0.0002,

  signalVariation: 1.2,
  temperatureVariation: 0.12,
  headingVariation: 1.5,

  environmentalSignalImpact: 0.2,

  defaultReturnSpeed: 8,
  returnDescentRate: 0.35,

  maximumDeltaSeconds: 1,
} as const;

// ============================================
// TYPES
// ============================================

export interface DroneSimulationOptions {
  deltaSeconds?: number;
  random?: () => number;
  environmentalFactor?: number;
}

export interface DroneSimulationResult {
  drone: Drone;
  landed: boolean;
  batteryCritical: boolean;
  signalWeak: boolean;
  events: DroneSimulationEvent[];
}

export interface DroneSimulationEvent {
  type:
    | "DRONE_LANDED"
    | "BATTERY_WARNING"
    | "BATTERY_CRITICAL"
    | "SIGNAL_WARNING"
    | "SIGNAL_LOST"
    | "GPS_WARNING"
    | "TEMPERATURE_WARNING";

  droneId: string;
  message: string;
  timestamp: number;
}

interface MovementResult {
  coordinates?: [number, number];
  heading?: number;
  speed?: number;
  altitude?: number;
  verticalSpeed?: number;
  status?: DroneStatus;
}

// ============================================
// HELPERS
// ============================================

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function randomBetween(
  minimum: number,
  maximum: number,
  random: () => number,
): number {
  return minimum + random() * (maximum - minimum);
}

function normalizeHeading(heading: number): number {
  return ((heading % 360) + 360) % 360;
}

function normalizeDelta(deltaSeconds: number): number {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return 0;
  }

  return Math.min(deltaSeconds, DRONE_SIMULATION_CONFIG.maximumDeltaSeconds);
}

function isValidCoordinates(coordinates: [number, number]): boolean {
  const [longitude, latitude] = coordinates;

  return (
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    latitude >= -90 &&
    latitude <= 90
  );
}

function isFlyingStatus(status: DroneStatus): boolean {
  return (
    status === "IN FLIGHT" || status === "RETURNING" || status === "HOLDING"
  );
}

// ============================================
// DISTANCE CALCULATION
// ============================================

export function calculateDistanceMeters(
  start: [number, number],
  end: [number, number],
): number {
  if (!isValidCoordinates(start) || !isValidCoordinates(end)) {
    return 0;
  }

  return calculateDistance(
    {
      longitude: start[0],
      latitude: start[1],
    },
    {
      longitude: end[0],
      latitude: end[1],
    },
  );
}

// ============================================
// BEARING CALCULATION
// ============================================

export function calculateDroneBearing(
  start: [number, number],
  end: [number, number],
): number {
  if (!isValidCoordinates(start) || !isValidCoordinates(end)) {
    return 0;
  }

  return calculateBearing(
    {
      longitude: start[0],
      latitude: start[1],
    },
    {
      longitude: end[0],
      latitude: end[1],
    },
  );
}

// ============================================
// POSITION CALCULATION
// ============================================

export function calculateNextPosition(
  coordinates: [number, number],
  speed: number,
  heading: number,
  deltaSeconds: number,
): [number, number] {
  if (!isValidCoordinates(coordinates)) {
    return coordinates;
  }

  const safeSpeed = clamp(
    speed,
    DRONE_SIMULATION_CONFIG.minSpeed,
    DRONE_SIMULATION_CONFIG.maxSpeed,
  );

  const safeDelta = normalizeDelta(deltaSeconds);

  const nextPosition = calculateNewPosition(
    {
      longitude: coordinates[0],
      latitude: coordinates[1],
    },
    normalizeHeading(heading),
    safeSpeed,
    safeDelta,
  );

  return [nextPosition.longitude, nextPosition.latitude];
}

// ============================================
// BATTERY SIMULATION
// ============================================

export function simulateBattery(drone: Drone, deltaSeconds: number): number {
  const delta = normalizeDelta(deltaSeconds);

  if (delta === 0) {
    return clamp(drone.battery, 0, 100);
  }

  if (drone.status === "EMERGENCY STOP") {
    return clamp(drone.battery, 0, 100);
  }

  if (drone.status === "STANDBY") {
    const standbyDrain =
      DRONE_SIMULATION_CONFIG.standbyBatteryDrainPerSecond * delta;

    return clamp(drone.battery - standbyDrain, 0, 100);
  }

  const movementFactor = clamp(drone.speed / 10, 0, 3);

  const altitudeFactor = clamp(drone.altitude / 150, 0, 3);

  const recordingFactor = drone.isRecording ? 1.35 : 1;

  const drain =
    DRONE_SIMULATION_CONFIG.batteryDrainPerSecond *
    (1 + movementFactor + altitudeFactor) *
    recordingFactor *
    delta;

  return clamp(drone.battery - drain, 0, 100);
}

// ============================================
// SIGNAL SIMULATION
// ============================================

export function simulateSignal(
  currentSignal: number,
  environmentalFactor: number,
  random: () => number = Math.random,
): number {
  const variation = randomBetween(
    -DRONE_SIMULATION_CONFIG.signalVariation,
    DRONE_SIMULATION_CONFIG.signalVariation,
    random,
  );

  const environmentalImpact =
    clamp(environmentalFactor, 0, 10) *
    DRONE_SIMULATION_CONFIG.environmentalSignalImpact;

  return Number(
    clamp(currentSignal + variation - environmentalImpact, 0, 100).toFixed(1),
  );
}

// ============================================
// TEMPERATURE SIMULATION
// ============================================

export function simulateTemperature(
  currentTemperature: number,
  speed: number,
  random: () => number = Math.random,
): number {
  const variation = randomBetween(
    -DRONE_SIMULATION_CONFIG.temperatureVariation,
    DRONE_SIMULATION_CONFIG.temperatureVariation,
    random,
  );

  const operatingHeat = speed > 0 ? 0.015 : -0.01;

  return Number(
    clamp(currentTemperature + variation + operatingHeat, 20, 95).toFixed(1),
  );
}

// ============================================
// GPS SIMULATION
// ============================================

export function simulateGpsSatellites(
  currentSatellites: number,
  random: () => number = Math.random,
): number {
  const variation = randomBetween(-1, 1, random);

  return Math.round(
    clamp(
      currentSatellites + variation,
      DRONE_SIMULATION_CONFIG.minGpsSatellites,
      DRONE_SIMULATION_CONFIG.maxGpsSatellites,
    ),
  );
}

// ============================================
// FLIGHT MOVEMENT
// ============================================

export function simulateFlightMovement(
  drone: Drone,
  deltaSeconds: number,
  random: () => number = Math.random,
): MovementResult {
  const delta = normalizeDelta(deltaSeconds);

  const headingVariation = randomBetween(
    -DRONE_SIMULATION_CONFIG.headingVariation,
    DRONE_SIMULATION_CONFIG.headingVariation,
    random,
  );

  const targetHeading = normalizeHeading(drone.heading + headingVariation);

  const nextHeading = calculateHeadingChange(
    drone.heading,
    targetHeading,
    45,
    delta,
  );

  const speedVariation = randomBetween(-0.12, 0.12, random);

  const targetSpeed = clamp(
    drone.speed + speedVariation,
    DRONE_SIMULATION_CONFIG.minSpeed,
    DRONE_SIMULATION_CONFIG.maxSpeed,
  );

  const nextSpeed = calculateSpeedChange(drone.speed, targetSpeed, 2, delta);

  const nextAltitude = clamp(
    drone.altitude + drone.verticalSpeed * delta,
    0,
    DRONE_SIMULATION_CONFIG.maxAltitude,
  );

  const nextCoordinates = calculateNextPosition(
    drone.coordinates,
    nextSpeed,
    nextHeading,
    delta,
  );

  return {
    coordinates: nextCoordinates,
    heading: nextHeading,
    speed: nextSpeed,
    altitude: nextAltitude,
    verticalSpeed: drone.verticalSpeed,
  };
}

// ============================================
// HOLD POSITION
// ============================================

export function simulateHoldingPosition(drone: Drone): MovementResult {
  return {
    coordinates: [...drone.coordinates],
    speed: 0,
    verticalSpeed: 0,
    altitude: drone.altitude,
    heading: drone.heading,
    status: "HOLDING",
  };
}

// ============================================
// RETURN TO BASE
// ============================================

export function simulateReturnToBase(
  drone: Drone,
  deltaSeconds: number,
): MovementResult {
  const delta = normalizeDelta(deltaSeconds);

  const distance = calculateDistanceMeters(
    drone.coordinates,
    drone.homeCoordinates,
  );

  const landingDistance = DRONE_SIMULATION_CONFIG.landingDistanceMeters;

  // Close to home: descend vertically before landing.
  if (distance <= landingDistance) {
    const descentRate = DRONE_SIMULATION_CONFIG.returnDescentRate;

    const nextAltitude = Math.max(0, drone.altitude - descentRate * delta);

    const landed =
      nextAltitude <= DRONE_SIMULATION_CONFIG.landingAltitudeMeters;

    return {
      coordinates: [...drone.homeCoordinates],
      heading: drone.heading,
      speed: 0,
      altitude: landed ? 0 : nextAltitude,
      verticalSpeed: landed ? 0 : -descentRate,
      status: landed ? "STANDBY" : "RETURNING",
    };
  }

  const bearing = calculateDroneBearing(
    drone.coordinates,
    drone.homeCoordinates,
  );

  const returnSpeed = clamp(
    drone.speed || DRONE_SIMULATION_CONFIG.defaultReturnSpeed,
    5,
    12,
  );

  const travelDistance = returnSpeed * delta;

  // Move no farther than the remaining distance.
  const movementSpeed =
    travelDistance >= distance
      ? distance / Math.max(delta, 0.001)
      : returnSpeed;

  const nextCoordinates = calculateNextPosition(
    drone.coordinates,
    movementSpeed,
    bearing,
    delta,
  );

  const nextAltitude = Math.max(
    0,
    drone.altitude - DRONE_SIMULATION_CONFIG.returnDescentRate * delta,
  );

  return {
    coordinates: nextCoordinates,
    heading: bearing,
    speed: movementSpeed,
    altitude: nextAltitude,
    verticalSpeed:
      nextAltitude > 0 ? -DRONE_SIMULATION_CONFIG.returnDescentRate : 0,
    status: "RETURNING",
  };
}

// ============================================
// EVENT GENERATION
// ============================================

function generateDroneEvents(
  drone: Drone,
  previousDrone: Drone,
  landed: boolean,
  timestamp: number,
): DroneSimulationEvent[] {
  const events: DroneSimulationEvent[] = [];

  if (landed) {
    events.push({
      type: "DRONE_LANDED",
      droneId: drone.id,
      message: `${drone.name} has landed at its home position.`,
      timestamp,
    });
  }

  if (previousDrone.battery > 20 && drone.battery <= 20) {
    events.push({
      type: "BATTERY_WARNING",
      droneId: drone.id,
      message: `${drone.name} battery is critically low.`,
      timestamp,
    });
  }

  if (previousDrone.battery > 10 && drone.battery <= 10) {
    events.push({
      type: "BATTERY_CRITICAL",
      droneId: drone.id,
      message: `${drone.name} battery level is below 10%.`,
      timestamp,
    });
  }

  if (previousDrone.signal >= 50 && drone.signal < 50) {
    events.push({
      type: "SIGNAL_WARNING",
      droneId: drone.id,
      message: `${drone.name} communication signal is weak.`,
      timestamp,
    });
  }

  if (previousDrone.signal >= 20 && drone.signal < 20) {
    events.push({
      type: "SIGNAL_LOST",
      droneId: drone.id,
      message: `${drone.name} communication signal is critically low.`,
      timestamp,
    });
  }

  if (previousDrone.gpsSatellites > 6 && drone.gpsSatellites <= 6) {
    events.push({
      type: "GPS_WARNING",
      droneId: drone.id,
      message: `${drone.name} GPS satellite count is low.`,
      timestamp,
    });
  }

  if (previousDrone.temperature < 70 && drone.temperature >= 70) {
    events.push({
      type: "TEMPERATURE_WARNING",
      droneId: drone.id,
      message: `${drone.name} temperature is above normal.`,
      timestamp,
    });
  }

  return events;
}

// ============================================
// MAIN DRONE SIMULATOR
// ============================================

export function simulateDroneStep(
  drone: Drone,
  options: DroneSimulationOptions = {},
): DroneSimulationResult {
  const {
    deltaSeconds = 1,
    random = Math.random,
    environmentalFactor = 0,
  } = options;

  const safeDelta = normalizeDelta(deltaSeconds);

  if (safeDelta === 0) {
    return {
      drone,
      landed: false,
      batteryCritical: drone.battery <= 20,
      signalWeak: drone.signal < 50,
      events: [],
    };
  }

  // ------------------------------------------
  // EMERGENCY STOP
  // ------------------------------------------

  if (drone.status === "EMERGENCY STOP") {
    const emergencyDrone: Drone = {
      ...drone,
      speed: 0,
      verticalSpeed: 0,
      updatedAt: Date.now(),
    };

    return {
      drone: emergencyDrone,
      landed: false,
      batteryCritical: drone.battery <= 20,
      signalWeak: drone.signal < 50,
      events: [],
    };
  }

  // ------------------------------------------
  // MOVEMENT
  // ------------------------------------------

  let movement: MovementResult = {};

  switch (drone.status) {
    case "IN FLIGHT":
      movement = simulateFlightMovement(drone, safeDelta, random);
      break;

    case "RETURNING":
      movement = simulateReturnToBase(drone, safeDelta);
      break;

    case "HOLDING":
      movement = simulateHoldingPosition(drone);
      break;

    case "STANDBY":
      movement = {
        coordinates: [...drone.coordinates],
        heading: drone.heading,
        speed: 0,
        altitude: 0,
        verticalSpeed: 0,
        status: "STANDBY",
      };
      break;

    default:
      movement = {};
      break;
  }

  // ------------------------------------------
  // TELEMETRY
  // ------------------------------------------

  const nextSpeed = movement.speed ?? drone.speed;

  const nextBattery = simulateBattery(drone, safeDelta);

  const nextSignal = simulateSignal(drone.signal, environmentalFactor, random);

  const nextTemperature = simulateTemperature(
    drone.temperature,
    nextSpeed,
    random,
  );

  const nextGpsSatellites = simulateGpsSatellites(drone.gpsSatellites, random);

  // ------------------------------------------
  // STATUS
  // ------------------------------------------

  // Battery depletion does not teleport the drone
  // to the ground. It remains in its current simulated
  // flight state until another simulation rule acts.
  const nextStatus: DroneStatus = movement.status ?? drone.status;

  const landed = drone.status === "RETURNING" && nextStatus === "STANDBY";

  // ------------------------------------------
  // UPDATED DRONE
  // ------------------------------------------

  const nextDrone: Drone = {
    ...drone,
    ...movement,

    status: nextStatus,

    battery: nextBattery,
    signal: nextSignal,
    temperature: nextTemperature,
    gpsSatellites: nextGpsSatellites,

    updatedAt: Date.now(),
  };

  // ------------------------------------------
  // EVENTS
  // ------------------------------------------

  const events = generateDroneEvents(nextDrone, drone, landed, Date.now());

  return {
    drone: nextDrone,
    landed,
    batteryCritical: nextBattery <= 20,
    signalWeak: nextSignal < 50,
    events,
  };
}

// ============================================
// BATCH FLEET SIMULATION
// ============================================

export function simulateFleetStep(
  drones: Drone[],
  options: DroneSimulationOptions = {},
): DroneSimulationResult[] {
  return drones.map((drone) => simulateDroneStep(drone, options));
}

// ============================================
// DRONE STATUS HELPERS
// ============================================

export function getDroneSimulationStatus(drone: Drone) {
  return {
    isFlying: isFlyingStatus(drone.status),

    isReturning: drone.status === "RETURNING",

    isHolding: drone.status === "HOLDING",

    isGrounded: drone.status === "STANDBY",

    isEmergency: drone.status === "EMERGENCY STOP",

    batteryCritical: drone.battery <= 20,

    signalWeak: drone.signal < 50,

    cameraActive: drone.cameraConnected,

    recording: drone.isRecording,
  };
}

// ============================================
// SIMULATION VALIDATION
// ============================================

export function validateDroneSimulation(drone: Drone): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (!isValidCoordinates(drone.coordinates)) {
    errors.push("Invalid drone coordinates.");
  }

  if (!isValidCoordinates(drone.homeCoordinates)) {
    errors.push("Invalid home coordinates.");
  }

  if (
    drone.altitude < 0 ||
    drone.altitude > DRONE_SIMULATION_CONFIG.maxAltitude
  ) {
    errors.push("Altitude is outside simulation limits.");
  }

  if (
    drone.speed < DRONE_SIMULATION_CONFIG.minSpeed ||
    drone.speed > DRONE_SIMULATION_CONFIG.maxSpeed
  ) {
    errors.push("Speed is outside simulation limits.");
  }

  if (drone.battery < 0 || drone.battery > 100) {
    errors.push("Battery percentage is invalid.");
  }

  if (drone.signal < 0 || drone.signal > 100) {
    errors.push("Signal strength is invalid.");
  }

  if (
    drone.gpsSatellites < DRONE_SIMULATION_CONFIG.minGpsSatellites ||
    drone.gpsSatellites > DRONE_SIMULATION_CONFIG.maxGpsSatellites
  ) {
    errors.push("GPS satellite count is outside simulation limits.");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
