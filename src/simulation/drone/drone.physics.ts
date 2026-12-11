import type { Drone } from "../../store/drone.store";

// ============================================
// CONSTANTS
// ============================================

const EARTH_RADIUS_METERS = 6_371_000;

const DEGREES_TO_RADIANS = Math.PI / 180;
const RADIANS_TO_DEGREES = 180 / Math.PI;

const MIN_SPEED = 0;
const MAX_SPEED = 35;

const MIN_ALTITUDE = 0;
const MAX_ALTITUDE = 500;

// const MIN_HEADING = 0;
// const MAX_HEADING = 360;

const POSITION_EPSILON = 0.5;

// ============================================
// TYPES
// ============================================

export interface GeoPosition {
  longitude: number;
  latitude: number;
}

export interface DronePhysicsInput {
  position: GeoPosition;
  heading: number;
  speed: number;
  deltaTime: number;
}

export interface DronePhysicsResult {
  position: GeoPosition;
  heading: number;
  speed: number;
  distanceTravelled: number;
}

export interface DroneMovementOptions {
  deltaTime: number;
  speed?: number;
  heading?: number;
}

export interface AltitudeMovementOptions {
  currentAltitude: number;
  targetAltitude: number;
  climbRate?: number;
  deltaTime: number;
}

export interface ReturnToHomeResult {
  heading: number;
  distanceToHome: number;
  reachedHome: boolean;
}

// ============================================
// BASIC HELPERS
// ============================================

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function normalizeHeading(heading: number): number {
  return ((heading % 360) + 360) % 360;
}

function normalizeDeltaTime(deltaTime: number): number {
  if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
    return 0;
  }

  // Prevent large position jumps after a delayed simulation tick.
  return Math.min(deltaTime, 1);
}

function toRadians(degrees: number): number {
  return degrees * DEGREES_TO_RADIANS;
}

function toDegrees(radians: number): number {
  return radians * RADIANS_TO_DEGREES;
}

function isValidPosition(position: GeoPosition): boolean {
  return (
    Number.isFinite(position.longitude) &&
    Number.isFinite(position.latitude) &&
    position.longitude >= -180 &&
    position.longitude <= 180 &&
    position.latitude >= -90 &&
    position.latitude <= 90
  );
}

// ============================================
// DISTANCE CALCULATION
// HAVERSINE FORMULA
// ============================================

export function calculateDistance(
  start: GeoPosition,
  end: GeoPosition,
): number {
  if (!isValidPosition(start) || !isValidPosition(end)) {
    return 0;
  }

  const lat1 = toRadians(start.latitude);
  const lat2 = toRadians(end.latitude);

  const deltaLat = toRadians(end.latitude - start.latitude);

  const deltaLon = toRadians(end.longitude - start.longitude);

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  const safeA = clamp(a, 0, 1);

  const c = 2 * Math.atan2(Math.sqrt(safeA), Math.sqrt(1 - safeA));

  return EARTH_RADIUS_METERS * c;
}

// ============================================
// BEARING CALCULATION
// ============================================

export function calculateBearing(start: GeoPosition, end: GeoPosition): number {
  if (!isValidPosition(start) || !isValidPosition(end)) {
    return 0;
  }

  const lat1 = toRadians(start.latitude);
  const lat2 = toRadians(end.latitude);

  const deltaLon = toRadians(end.longitude - start.longitude);

  const y = Math.sin(deltaLon) * Math.cos(lat2);

  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);

  const bearing = toDegrees(Math.atan2(y, x));

  return normalizeHeading(bearing);
}

// ============================================
// MOVE POSITION
// ============================================

export function calculateNewPosition(
  position: GeoPosition,
  heading: number,
  speed: number,
  deltaTime: number,
): GeoPosition {
  if (!isValidPosition(position)) {
    return position;
  }

  const time = normalizeDeltaTime(deltaTime);

  if (time === 0) {
    return { ...position };
  }

  const safeSpeed = clamp(speed, MIN_SPEED, MAX_SPEED);

  const distance = safeSpeed * time;

  if (distance === 0) {
    return { ...position };
  }

  const bearing = toRadians(normalizeHeading(heading));

  const angularDistance = distance / EARTH_RADIUS_METERS;

  const lat1 = toRadians(position.latitude);
  const lon1 = toRadians(position.longitude);

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angularDistance) +
      Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing),
  );

  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1),
      Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2),
    );

  return {
    longitude: ((toDegrees(lon2) + 540) % 360) - 180,
    latitude: toDegrees(lat2),
  };
}

// ============================================
// MAIN MOVEMENT CALCULATION
// ============================================

export function calculateDroneMovement(
  input: DronePhysicsInput,
): DronePhysicsResult {
  const safeSpeed = clamp(input.speed, MIN_SPEED, MAX_SPEED);

  const heading = normalizeHeading(input.heading);

  const position = calculateNewPosition(
    input.position,
    heading,
    safeSpeed,
    input.deltaTime,
  );

  const distanceTravelled = safeSpeed * normalizeDeltaTime(input.deltaTime);

  return {
    position,
    heading,
    speed: safeSpeed,
    distanceTravelled,
  };
}

// ============================================
// UPDATE DRONE POSITION
// ============================================

export function updateDronePosition(
  drone: Drone,
  options: DroneMovementOptions,
): Pick<Drone, "coordinates" | "heading" | "speed"> {
  const heading = normalizeHeading(options.heading ?? drone.heading);

  const speed = clamp(options.speed ?? drone.speed, MIN_SPEED, MAX_SPEED);

  const position = calculateNewPosition(
    {
      longitude: drone.coordinates[0],
      latitude: drone.coordinates[1],
    },
    heading,
    speed,
    options.deltaTime,
  );

  return {
    coordinates: [position.longitude, position.latitude],
    heading,
    speed,
  };
}

// ============================================
// ALTITUDE PHYSICS
// ============================================

export function calculateAltitudeChange(
  options: AltitudeMovementOptions,
): number {
  const { currentAltitude, targetAltitude, climbRate = 3, deltaTime } = options;

  const time = normalizeDeltaTime(deltaTime);

  const current = clamp(currentAltitude, MIN_ALTITUDE, MAX_ALTITUDE);

  const target = clamp(targetAltitude, MIN_ALTITUDE, MAX_ALTITUDE);

  const safeClimbRate = clamp(climbRate, 0.1, 10);

  const difference = target - current;

  if (Math.abs(difference) <= POSITION_EPSILON) {
    return target;
  }

  const maximumChange = safeClimbRate * time;

  const change = clamp(difference, -maximumChange, maximumChange);

  return clamp(current + change, MIN_ALTITUDE, MAX_ALTITUDE);
}

// ============================================
// VERTICAL SPEED
// ============================================

export function calculateVerticalSpeed(
  currentAltitude: number,
  previousAltitude: number,
  deltaTime: number,
): number {
  const time = normalizeDeltaTime(deltaTime);

  if (time === 0) return 0;

  const verticalSpeed = (currentAltitude - previousAltitude) / time;

  return clamp(verticalSpeed, -10, 10);
}

// ============================================
// HEADING INTERPOLATION
// ============================================

export function calculateHeadingChange(
  currentHeading: number,
  targetHeading: number,
  turnRate = 45,
  deltaTime = 1,
): number {
  const current = normalizeHeading(currentHeading);
  const target = normalizeHeading(targetHeading);

  const time = normalizeDeltaTime(deltaTime);

  if (time === 0) return current;

  let difference = target - current;

  // Find the shortest turning direction.
  difference = ((difference + 540) % 360) - 180;

  const maximumTurn = clamp(turnRate, 1, 180) * time;

  if (Math.abs(difference) <= maximumTurn) {
    return target;
  }

  const direction = Math.sign(difference);

  return normalizeHeading(current + direction * maximumTurn);
}

// ============================================
// SPEED INTERPOLATION
// ============================================

export function calculateSpeedChange(
  currentSpeed: number,
  targetSpeed: number,
  acceleration = 2,
  deltaTime = 1,
): number {
  const current = clamp(currentSpeed, MIN_SPEED, MAX_SPEED);

  const target = clamp(targetSpeed, MIN_SPEED, MAX_SPEED);

  const time = normalizeDeltaTime(deltaTime);

  if (time === 0) return current;

  const maximumChange = clamp(acceleration, 0.1, 10) * time;

  const difference = target - current;

  if (Math.abs(difference) <= maximumChange) {
    return target;
  }

  return clamp(
    current + Math.sign(difference) * maximumChange,
    MIN_SPEED,
    MAX_SPEED,
  );
}

// ============================================
// RETURN TO HOME
// ============================================

export function calculateReturnToHome(
  currentPosition: GeoPosition,
  homePosition: GeoPosition,
  arrivalRadius = 12,
): ReturnToHomeResult {
  const distanceToHome = calculateDistance(currentPosition, homePosition);

  const safeArrivalRadius = Math.max(0, arrivalRadius);

  return {
    heading:
      distanceToHome <= safeArrivalRadius
        ? 0
        : calculateBearing(currentPosition, homePosition),

    distanceToHome,

    reachedHome: distanceToHome <= safeArrivalRadius,
  };
}

// ============================================
// MOVE TOWARD HOME
// ============================================

export function moveDroneTowardHome(
  drone: Drone,
  deltaTime: number,
  returnSpeed = 8,
): {
  coordinates: [number, number];
  heading: number;
  speed: number;
  distanceToHome: number;
  reachedHome: boolean;
} {
  const currentPosition: GeoPosition = {
    longitude: drone.coordinates[0],
    latitude: drone.coordinates[1],
  };

  const homePosition: GeoPosition = {
    longitude: drone.homeCoordinates[0],
    latitude: drone.homeCoordinates[1],
  };

  const returnData = calculateReturnToHome(currentPosition, homePosition);

  if (returnData.reachedHome) {
    return {
      coordinates: [homePosition.longitude, homePosition.latitude],
      heading: returnData.heading,
      speed: 0,
      distanceToHome: 0,
      reachedHome: true,
    };
  }

  const speed = clamp(returnSpeed, MIN_SPEED, MAX_SPEED);

  const distanceAvailable = speed * normalizeDeltaTime(deltaTime);

  // Avoid moving past the home position.
  const movementDistance = Math.min(
    distanceAvailable,
    returnData.distanceToHome,
  );

  const movementSpeed =
    normalizeDeltaTime(deltaTime) > 0
      ? movementDistance / normalizeDeltaTime(deltaTime)
      : 0;

  const nextPosition = calculateNewPosition(
    currentPosition,
    returnData.heading,
    movementSpeed,
    deltaTime,
  );

  const nextDistance = calculateDistance(nextPosition, homePosition);

  const reachedHome = nextDistance <= POSITION_EPSILON;

  return {
    coordinates: reachedHome
      ? [homePosition.longitude, homePosition.latitude]
      : [nextPosition.longitude, nextPosition.latitude],

    heading: returnData.heading,

    speed: reachedHome ? 0 : movementSpeed,

    distanceToHome: reachedHome ? 0 : nextDistance,

    reachedHome,
  };
}

// ============================================
// DISTANCE FORMATTING
// ============================================

export function formatDistance(distanceInMeters: number): string {
  const distance = Math.max(0, distanceInMeters);

  if (distance >= 1000) {
    return `${(distance / 1000).toFixed(2)} km`;
  }

  return `${distance.toFixed(1)} m`;
}

// ============================================
// SPEED FORMATTING
// ============================================

export function formatSpeed(speedInMetersPerSecond: number): string {
  const speed = Math.max(0, speedInMetersPerSecond);

  return `${speed.toFixed(1)} m/s`;
}

// ============================================
// COMPASS DIRECTION
// ============================================

export function getCompassDirection(heading: number): string {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

  const normalized = normalizeHeading(heading);

  const index = Math.round(normalized / 45) % 8;

  return directions[index];
}

// ============================================
// COORDINATE VALIDATION
// ============================================

export function validateCoordinates(
  longitude: number,
  latitude: number,
): boolean {
  return (
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    latitude >= -90 &&
    latitude <= 90
  );
}

// ============================================
// PHYSICS CONFIGURATION
// ============================================

export const DRONE_PHYSICS_CONFIG = {
  earthRadius: EARTH_RADIUS_METERS,

  limits: {
    minimumSpeed: MIN_SPEED,
    maximumSpeed: MAX_SPEED,
    minimumAltitude: MIN_ALTITUDE,
    maximumAltitude: MAX_ALTITUDE,
  },

  movement: {
    defaultReturnSpeed: 8,
    defaultAcceleration: 2,
    defaultTurnRate: 45,
    defaultClimbRate: 3,
    arrivalRadius: 12,
  },

  precision: {
    positionEpsilon: POSITION_EPSILON,
  },
} as const;
