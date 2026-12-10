import { z } from "zod";

// ============================================
// COMMON VALIDATORS
// ============================================

export const idSchema = z.string().min(1, "ID is required");

export const timestampSchema = z.string().datetime({ offset: true });

// ============================================
// DRONE STATUS
// ============================================

export const droneStatusSchema = z.enum([
  "in-flight",
  "standby",
  "returning",
  "offline",
  "maintenance",
]);

export const droneModeSchema = z.enum([
  "manual",
  "assisted",
  "autonomous",
  "simulation",
]);

// ============================================
// DRONE SCHEMA
// ============================================

export const droneSchema = z.object({
  id: idSchema,

  name: z.string().min(1),

  model: z.string().default("Virtual Drone"),

  status: droneStatusSchema,

  mode: droneModeSchema,

  battery: z.number().min(0).max(100),

  createdAt: timestampSchema.optional(),
  updatedAt: timestampSchema.optional(),
});

// ============================================
// TELEMETRY SCHEMA
// ============================================

export const telemetrySchema = z.object({
  droneId: idSchema,

  latitude: z.number().min(-90).max(90),

  longitude: z.number().min(-180).max(180),

  altitude: z.number().min(0),

  speed: z.number().min(0),

  heading: z.number().min(0).max(360),

  verticalSpeed: z.number(),

  battery: z.number().min(0).max(100),

  gpsSatellites: z.number().int().min(0),

  signalStrength: z.number().min(0).max(100),

  temperature: z.number(),

  timestamp: timestampSchema,
});

// ============================================
// WAYPOINT SCHEMA
// ============================================

export const waypointSchema = z.object({
  id: idSchema,

  name: z.string().min(1),

  latitude: z.number().min(-90).max(90),

  longitude: z.number().min(-180).max(180),

  altitude: z.number().min(0),

  speed: z.number().min(0),

  order: z.number().int().min(0),
});

// ============================================
// MISSION STATUS
// ============================================

export const missionStatusSchema = z.enum([
  "draft",
  "planned",
  "simulating",
  "in-progress",
  "completed",
  "cancelled",
]);

export const missionTypeSchema = z.enum([
  "surveillance",
  "mapping",
  "inspection",
  "reconnaissance",
  "training",
]);

// ============================================
// MISSION SCHEMA
// ============================================

export const missionSchema = z.object({
  id: idSchema,

  name: z.string().min(3).max(100),

  description: z.string().optional(),

  type: missionTypeSchema,

  status: missionStatusSchema,

  droneId: idSchema,

  waypoints: z.array(waypointSchema).min(1),

  maxAltitude: z.number().positive(),

  createdAt: timestampSchema,

  updatedAt: timestampSchema.optional(),
});

// ============================================
// API RESPONSE SCHEMA
// ============================================

export const apiResponseSchema = <T extends z.ZodType>(dataSchema: T) =>
  z.object({
    success: z.boolean(),

    message: z.string().optional(),

    data: dataSchema,

    timestamp: timestampSchema.optional(),
  });

// ============================================
// EXPORT TYPES
// ============================================

export type DroneInput = z.infer<typeof droneSchema>;

export type DroneStatus = z.infer<typeof droneStatusSchema>;

export type DroneMode = z.infer<typeof droneModeSchema>;

export type TelemetryInput = z.infer<typeof telemetrySchema>;

export type WaypointInput = z.infer<typeof waypointSchema>;

export type MissionInput = z.infer<typeof missionSchema>;

export type MissionStatus = z.infer<typeof missionStatusSchema>;

export type MissionType = z.infer<typeof missionTypeSchema>;
