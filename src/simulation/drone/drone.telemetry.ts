import type { Drone } from "../../store/drone.store";

// ============================================
// TYPES
// ============================================

export type TelemetryHealth =
  | "EXCELLENT"
  | "GOOD"
  | "FAIR"
  | "POOR"
  | "CRITICAL";

export type TelemetryStatus = "NORMAL" | "WARNING" | "CRITICAL";

export interface DroneTelemetry {
  droneId: string;
  timestamp: number;

  position: {
    longitude: number;
    latitude: number;
  };

  altitude: number;
  speed: number;
  heading: number;
  verticalSpeed: number;

  battery: {
    percentage: number;
    voltage: number;
    current: number;
    estimatedFlightTime: number;
    health: TelemetryHealth;
    status: TelemetryStatus;
  };

  signal: {
    strength: number;
    quality: TelemetryHealth;
    status: TelemetryStatus;
  };

  gps: {
    satellites: number;
    accuracy: number;
    quality: TelemetryHealth;
    status: TelemetryStatus;
  };

  temperature: {
    value: number;
    status: TelemetryStatus;
  };

  flight: {
    status: Drone["status"];
    mode: Drone["flightMode"];
    isFlying: boolean;
    isReturning: boolean;
    isRecording: boolean;
    cameraConnected: boolean;
  };

  health: {
    score: number;
    status: TelemetryHealth;
    warnings: string[];
    criticalIssues: string[];
  };
}

export interface TelemetryHistoryPoint {
  timestamp: number;
  battery: number;
  signal: number;
  altitude: number;
  speed: number;
  temperature: number;
  gpsSatellites: number;
}

export interface TelemetrySimulationConfig {
  batteryDrainPerSecond: number;
  signalVariation: number;
  temperatureVariation: number;
  gpsVariation: number;
  batteryVoltageMin: number;
  batteryVoltageMax: number;
  lowBatteryThreshold: number;
  criticalBatteryThreshold: number;
  lowSignalThreshold: number;
  criticalSignalThreshold: number;
  minimumGpsSatellites: number;
  maximumGpsSatellites: number;
}

export interface TelemetryUpdate {
  battery: number;
  signal: number;
  temperature: number;
  gpsSatellites: number;
}

// ============================================
// CONFIGURATION
// ============================================

export const TELEMETRY_CONFIG: TelemetrySimulationConfig = {
  batteryDrainPerSecond: 0.012,

  signalVariation: 3,
  temperatureVariation: 0.4,
  gpsVariation: 1,

  batteryVoltageMin: 10.5,
  batteryVoltageMax: 12.6,

  lowBatteryThreshold: 30,
  criticalBatteryThreshold: 15,

  lowSignalThreshold: 60,
  criticalSignalThreshold: 35,

  minimumGpsSatellites: 4,
  maximumGpsSatellites: 18,
};

// ============================================
// GENERAL HELPERS
// ============================================

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randomInteger(min: number, max: number): number {
  return Math.floor(randomBetween(min, max + 1));
}

function round(value: number, decimals = 1): number {
  const factor = 10 ** decimals;

  return Math.round(value * factor) / factor;
}

function normalizeDeltaTime(deltaTime: number): number {
  if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
    return 0;
  }

  return Math.min(deltaTime, 1);
}

// ============================================
// HEALTH CLASSIFICATION
// ============================================

export function getTelemetryHealth(
  value: number,
  thresholds: {
    excellent: number;
    good: number;
    fair: number;
    higherIsBetter?: boolean;
  },
): TelemetryHealth {
  const { excellent, good, fair, higherIsBetter = true } = thresholds;

  if (higherIsBetter) {
    if (value >= excellent) return "EXCELLENT";
    if (value >= good) return "GOOD";
    if (value >= fair) return "FAIR";
    if (value > 0) return "POOR";

    return "CRITICAL";
  }

  if (value <= excellent) return "EXCELLENT";
  if (value <= good) return "GOOD";
  if (value <= fair) return "FAIR";

  return "POOR";
}

export function getTelemetryStatus(
  value: number,
  warningThreshold: number,
  criticalThreshold: number,
  higherIsBetter = true,
): TelemetryStatus {
  if (higherIsBetter) {
    if (value <= criticalThreshold) return "CRITICAL";
    if (value <= warningThreshold) return "WARNING";

    return "NORMAL";
  }

  if (value >= criticalThreshold) return "CRITICAL";
  if (value >= warningThreshold) return "WARNING";

  return "NORMAL";
}

// ============================================
// BATTERY TELEMETRY
// ============================================

export function calculateBatteryVoltage(batteryPercentage: number): number {
  const battery = clamp(batteryPercentage, 0, 100);

  const { batteryVoltageMin, batteryVoltageMax } = TELEMETRY_CONFIG;

  return round(
    batteryVoltageMin +
      (battery / 100) * (batteryVoltageMax - batteryVoltageMin),
    2,
  );
}

export function calculateBatteryCurrent(
  speed: number,
  altitude: number,
  isFlying: boolean,
): number {
  if (!isFlying) {
    return round(randomBetween(0.1, 0.3), 2);
  }

  const speedLoad = clamp(speed / 35, 0, 1);
  const altitudeLoad = clamp(altitude / 500, 0, 1);

  const current =
    1.2 + speedLoad * 2.1 + altitudeLoad * 0.7 + randomBetween(-0.1, 0.1);

  return round(clamp(current, 0.5, 5), 2);
}

export function calculateEstimatedFlightTime(
  batteryPercentage: number,
  speed: number,
  isFlying: boolean,
): number {
  const battery = clamp(batteryPercentage, 0, 100);

  if (battery <= 0) return 0;

  const averageDrain = isFlying ? 0.9 + clamp(speed / 35, 0, 1) * 0.5 : 0.25;

  return Math.round(battery / averageDrain);
}

export function getBatteryHealth(batteryPercentage: number): TelemetryHealth {
  return getTelemetryHealth(batteryPercentage, {
    excellent: 85,
    good: 65,
    fair: 40,
  });
}

export function getBatteryStatus(batteryPercentage: number): TelemetryStatus {
  return getTelemetryStatus(
    batteryPercentage,
    TELEMETRY_CONFIG.lowBatteryThreshold,
    TELEMETRY_CONFIG.criticalBatteryThreshold,
  );
}

// ============================================
// SIGNAL TELEMETRY
// ============================================

export function getSignalHealth(signalStrength: number): TelemetryHealth {
  return getTelemetryHealth(signalStrength, {
    excellent: 90,
    good: 75,
    fair: 55,
  });
}

export function getSignalStatus(signalStrength: number): TelemetryStatus {
  return getTelemetryStatus(
    signalStrength,
    TELEMETRY_CONFIG.lowSignalThreshold,
    TELEMETRY_CONFIG.criticalSignalThreshold,
  );
}

// ============================================
// GPS TELEMETRY
// ============================================

export function getGpsHealth(satellites: number): TelemetryHealth {
  return getTelemetryHealth(satellites, {
    excellent: 12,
    good: 9,
    fair: 6,
  });
}

export function calculateGpsAccuracy(satellites: number): number {
  const safeSatellites = clamp(satellites, 0, 24);

  if (safeSatellites < 4) return 50;

  const accuracy = 15 / Math.sqrt(safeSatellites);

  return round(clamp(accuracy, 0.5, 50), 2);
}

export function getGpsStatus(satellites: number): TelemetryStatus {
  if (satellites <= 4) return "CRITICAL";
  if (satellites <= 6) return "WARNING";

  return "NORMAL";
}

// ============================================
// TEMPERATURE TELEMETRY
// ============================================

export function getTemperatureStatus(temperature: number): TelemetryStatus {
  if (temperature >= 85) return "CRITICAL";
  if (temperature >= 70) return "WARNING";

  return "NORMAL";
}

// ============================================
// BATTERY DRAIN SIMULATION
// ============================================

export function simulateBatteryDrain(
  batteryPercentage: number,
  deltaTime: number,
  isFlying: boolean,
  speed: number,
): number {
  const time = normalizeDeltaTime(deltaTime);

  if (time === 0) {
    return clamp(batteryPercentage, 0, 100);
  }

  if (!isFlying) {
    return clamp(batteryPercentage, 0, 100);
  }

  const speedMultiplier = 0.8 + clamp(speed / 35, 0, 1) * 0.6;

  const drain = TELEMETRY_CONFIG.batteryDrainPerSecond * time * speedMultiplier;

  return round(clamp(batteryPercentage - drain, 0, 100), 2);
}

// ============================================
// SIGNAL FLUCTUATION
// ============================================

export function simulateSignalStrength(
  currentSignal: number,
  variation = TELEMETRY_CONFIG.signalVariation,
): number {
  const change = randomBetween(-variation, variation);

  return round(clamp(currentSignal + change, 0, 100), 1);
}

// ============================================
// TEMPERATURE FLUCTUATION
// ============================================

export function simulateTemperature(
  currentTemperature: number,
  variation = TELEMETRY_CONFIG.temperatureVariation,
): number {
  const change = randomBetween(-variation, variation);

  return round(clamp(currentTemperature + change, 20, 110), 1);
}

// ============================================
// GPS SATELLITE FLUCTUATION
// ============================================

export function simulateGpsSatellites(currentSatellites: number): number {
  const change = randomInteger(-1, 1);

  return Math.round(
    clamp(
      currentSatellites + change,
      TELEMETRY_CONFIG.minimumGpsSatellites,
      TELEMETRY_CONFIG.maximumGpsSatellites,
    ),
  );
}

// ============================================
// COMPLETE TELEMETRY UPDATE
// ============================================

export function simulateTelemetryUpdate(
  drone: Drone,
  deltaTime: number,
): TelemetryUpdate {
  const isFlying =
    drone.status === "IN FLIGHT" ||
    drone.status === "RETURNING" ||
    drone.status === "HOLDING";

  return {
    battery: simulateBatteryDrain(
      drone.battery,
      deltaTime,
      isFlying,
      drone.speed,
    ),

    signal: simulateSignalStrength(drone.signal),

    temperature: simulateTemperature(drone.temperature),

    gpsSatellites: simulateGpsSatellites(drone.gpsSatellites),
  };
}

// ============================================
// TELEMETRY WARNINGS
// ============================================

export function getTelemetryWarnings(drone: Drone): {
  warnings: string[];
  criticalIssues: string[];
} {
  const warnings: string[] = [];
  const criticalIssues: string[] = [];

  if (drone.battery <= TELEMETRY_CONFIG.criticalBatteryThreshold) {
    criticalIssues.push("CRITICAL BATTERY LEVEL");
  } else if (drone.battery <= TELEMETRY_CONFIG.lowBatteryThreshold) {
    warnings.push("LOW BATTERY LEVEL");
  }

  if (drone.signal <= TELEMETRY_CONFIG.criticalSignalThreshold) {
    criticalIssues.push("CRITICAL SIGNAL STRENGTH");
  } else if (drone.signal <= TELEMETRY_CONFIG.lowSignalThreshold) {
    warnings.push("WEAK COMMUNICATION SIGNAL");
  }

  if (drone.gpsSatellites <= 4) {
    criticalIssues.push("GPS SATELLITE LOCK CRITICAL");
  } else if (drone.gpsSatellites <= 6) {
    warnings.push("LOW GPS SATELLITE COUNT");
  }

  if (drone.temperature >= 85) {
    criticalIssues.push("HIGH TEMPERATURE DETECTED");
  } else if (drone.temperature >= 70) {
    warnings.push("TEMPERATURE ABOVE NORMAL");
  }

  if (drone.status === "EMERGENCY STOP") {
    criticalIssues.push("EMERGENCY STOP ACTIVE");
  }

  if (!drone.cameraConnected) {
    warnings.push("CAMERA CONNECTION OFFLINE");
  }

  return {
    warnings,
    criticalIssues,
  };
}

// ============================================
// TELEMETRY HEALTH SCORE
// ============================================

export function calculateTelemetryHealthScore(drone: Drone): number {
  const batteryScore = clamp(drone.battery, 0, 100);
  const signalScore = clamp(drone.signal, 0, 100);

  const gpsScore = clamp((drone.gpsSatellites / 12) * 100, 0, 100);

  const temperatureScore =
    drone.temperature >= 85 ? 0 : drone.temperature >= 70 ? 50 : 100;

  const cameraScore = drone.cameraConnected ? 100 : 60;

  const weights = {
    battery: 0.3,
    signal: 0.25,
    gps: 0.2,
    temperature: 0.15,
    camera: 0.1,
  };

  const score =
    batteryScore * weights.battery +
    signalScore * weights.signal +
    gpsScore * weights.gps +
    temperatureScore * weights.temperature +
    cameraScore * weights.camera;

  return Math.round(clamp(score, 0, 100));
}

export function getOverallTelemetryHealth(score: number): TelemetryHealth {
  return getTelemetryHealth(score, {
    excellent: 90,
    good: 75,
    fair: 55,
  });
}

// ============================================
// COMPLETE DRONE TELEMETRY
// ============================================

export function generateDroneTelemetry(drone: Drone): DroneTelemetry {
  const batteryHealth = getBatteryHealth(drone.battery);
  const batteryStatus = getBatteryStatus(drone.battery);

  const signalHealth = getSignalHealth(drone.signal);
  const signalStatus = getSignalStatus(drone.signal);

  const gpsHealth = getGpsHealth(drone.gpsSatellites);
  const gpsStatus = getGpsStatus(drone.gpsSatellites);

  const temperatureStatus = getTemperatureStatus(drone.temperature);

  const isFlying =
    drone.status === "IN FLIGHT" ||
    drone.status === "RETURNING" ||
    drone.status === "HOLDING";

  const { warnings, criticalIssues } = getTelemetryWarnings(drone);

  const healthScore = calculateTelemetryHealthScore(drone);

  return {
    droneId: drone.id,
    timestamp: Date.now(),

    position: {
      longitude: drone.coordinates[0],
      latitude: drone.coordinates[1],
    },

    altitude: round(drone.altitude, 1),
    speed: round(drone.speed, 1),
    heading: round(drone.heading, 1),
    verticalSpeed: round(drone.verticalSpeed, 1),

    battery: {
      percentage: round(drone.battery, 1),
      voltage: calculateBatteryVoltage(drone.battery),
      current: calculateBatteryCurrent(drone.speed, drone.altitude, isFlying),
      estimatedFlightTime: calculateEstimatedFlightTime(
        drone.battery,
        drone.speed,
        isFlying,
      ),
      health: batteryHealth,
      status: batteryStatus,
    },

    signal: {
      strength: round(drone.signal, 1),
      quality: signalHealth,
      status: signalStatus,
    },

    gps: {
      satellites: drone.gpsSatellites,
      accuracy: calculateGpsAccuracy(drone.gpsSatellites),
      quality: gpsHealth,
      status: gpsStatus,
    },

    temperature: {
      value: round(drone.temperature, 1),
      status: temperatureStatus,
    },

    flight: {
      status: drone.status,
      mode: drone.flightMode,
      isFlying,
      isReturning: drone.status === "RETURNING",
      isRecording: drone.isRecording,
      cameraConnected: drone.cameraConnected,
    },

    health: {
      score: healthScore,
      status: getOverallTelemetryHealth(healthScore),
      warnings,
      criticalIssues,
    },
  };
}

// ============================================
// TELEMETRY HISTORY POINT
// ============================================

export function createTelemetryHistoryPoint(
  drone: Drone,
): TelemetryHistoryPoint {
  return {
    timestamp: Date.now(),
    battery: round(drone.battery, 1),
    signal: round(drone.signal, 1),
    altitude: round(drone.altitude, 1),
    speed: round(drone.speed, 1),
    temperature: round(drone.temperature, 1),
    gpsSatellites: drone.gpsSatellites,
  };
}

// ============================================
// TELEMETRY HISTORY MANAGER
// ============================================

export class TelemetryHistory {
  private history = new Map<string, TelemetryHistoryPoint[]>();

  private readonly maxPoints: number;

  constructor(maxPoints = 300) {
    this.maxPoints = Math.max(1, maxPoints);
  }

  add(drone: Drone): TelemetryHistoryPoint {
    const point = createTelemetryHistoryPoint(drone);

    const existing = this.history.get(drone.id) ?? [];

    existing.push(point);

    if (existing.length > this.maxPoints) {
      existing.splice(0, existing.length - this.maxPoints);
    }

    this.history.set(drone.id, existing);

    return point;
  }

  get(droneId: string): TelemetryHistoryPoint[] {
    return [...(this.history.get(droneId) ?? [])];
  }

  getLatest(droneId: string): TelemetryHistoryPoint | undefined {
    const points = this.history.get(droneId);

    return points?.[points.length - 1];
  }

  clear(droneId?: string): void {
    if (droneId) {
      this.history.delete(droneId);
      return;
    }

    this.history.clear();
  }

  getDroneCount(): number {
    return this.history.size;
  }

  getPointCount(droneId: string): number {
    return this.history.get(droneId)?.length ?? 0;
  }
}

// ============================================
// TELEMETRY UTILITIES
// ============================================

export function formatTelemetryValue(value: number, decimals = 1): string {
  return Number.isFinite(value) ? value.toFixed(decimals) : "--";
}

export function getTelemetryStatusLabel(status: TelemetryStatus): string {
  const labels: Record<TelemetryStatus, string> = {
    NORMAL: "NORMAL",
    WARNING: "WARNING",
    CRITICAL: "CRITICAL",
  };

  return labels[status];
}

export function isTelemetryCritical(telemetry: DroneTelemetry): boolean {
  return (
    telemetry.health.status === "CRITICAL" ||
    telemetry.health.criticalIssues.length > 0
  );
}

// ============================================
// SHARED HISTORY INSTANCE
// ============================================

export const telemetryHistory = new TelemetryHistory(300);
