import { useMemo } from "react";
import type { ReactNode } from "react";

import {
  Activity,
  ArrowDown,
  ArrowUp,
  Battery,
  Camera,
  Compass,
  Cpu,
  Gauge,
  Navigation,
  Radio,
  Satellite,
  ShieldCheck,
  // Thermometer,
  Timer,
  Waves,
  Zap,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";

import { useDroneStore, droneActions } from "../../../store/drone.store";

// ============================================
// TYPES
// ============================================

type AccentColor = "cyan" | "green" | "amber" | "purple";

type BatteryStatus = "NORMAL" | "MONITOR" | "LOW POWER";

type SignalStatus = "STRONG" | "MODERATE" | "WEAK";

// ============================================
// HELPERS
// ============================================

function getCompassDirection(heading: number): string {
  const directions = [
    "NORTH",
    "NORTH-EAST",
    "EAST",
    "SOUTH-EAST",
    "SOUTH",
    "SOUTH-WEST",
    "WEST",
    "NORTH-WEST",
  ];

  const normalized = ((heading % 360) + 360) % 360;

  return directions[Math.round(normalized / 45) % 8];
}

function getBatteryStatus(battery: number): BatteryStatus {
  if (battery < 25) return "LOW POWER";
  if (battery < 50) return "MONITOR";
  return "NORMAL";
}

function getSignalStatus(signal: number): SignalStatus {
  if (signal >= 80) return "STRONG";
  if (signal >= 60) return "MODERATE";
  return "WEAK";
}

function getStatusVariant(
  status: string,
): "success" | "warning" | "danger" | "neutral" | "info" {
  switch (status) {
    case "IN FLIGHT":
      return "success";
    case "RETURNING":
      return "warning";
    case "HOLDING":
      return "info";
    case "EMERGENCY STOP":
      return "danger";
    default:
      return "neutral";
  }
}

// ============================================
// SECTION HEADING
// ============================================

function SectionHeading({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className="text-core-cyan">{icon}</span>

        <div className="min-w-0">
          <h3 className="text-[10px] font-bold tracking-[0.14em] text-slate-200">
            {title}
          </h3>

          {description && (
            <p className="mt-1 text-[9px] text-slate-500">{description}</p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

// ============================================
// METRIC CARD
// ============================================

function MetricCard({
  label,
  value,
  unit,
  icon,
  description,
  accent = "cyan",
}: {
  label: string;
  value: string | number;
  unit?: string;
  icon: ReactNode;
  description?: string;
  accent?: AccentColor;
}) {
  const accentClasses: Record<AccentColor, string> = {
    cyan: "border-core-cyan/20 bg-core-cyan/10 text-core-cyan",
    green: "border-core-green/20 bg-core-green/10 text-core-green",
    amber: "border-core-amber/20 bg-core-amber/10 text-core-amber",
    purple: "border-core-purple/20 bg-core-purple/10 text-core-purple",
  };

  return (
    <div className="min-w-0 rounded-xl border border-core-border bg-[#081923] p-3 transition-colors hover:border-core-cyan/20 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[9px] font-bold tracking-wider text-slate-500">
          {label}
        </p>

        <div
          className={`shrink-0 rounded-lg border p-2 ${accentClasses[accent]}`}
        >
          {icon}
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-1">
        <span className="truncate text-2xl font-bold tabular-nums tracking-tight text-slate-100">
          {value}
        </span>

        {unit && (
          <span className="text-[10px] font-medium text-slate-500">{unit}</span>
        )}
      </div>

      {description && (
        <p className="mt-1 truncate text-[9px] text-slate-500">{description}</p>
      )}
    </div>
  );
}

// ============================================
// PROGRESS METRIC
// ============================================

function ProgressMetric({
  label,
  value,
  color,
  detail,
}: {
  label: string;
  value: number;
  color: string;
  detail: string;
}) {
  const progress = Math.min(100, Math.max(0, value));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-[9px] font-bold tracking-wider text-slate-400">
          {label}
        </span>

        <span className="font-mono text-xs font-bold tabular-nums text-slate-200">
          {progress.toFixed(1)}%
        </span>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-slate-800"
        role="progressbar"
        aria-label={label}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      <p className="mt-2 text-[9px] text-slate-500">{detail}</p>
    </div>
  );
}

// ============================================
// INFO ITEM
// ============================================

function InfoItem({
  label,
  value,
  color = "text-slate-200",
}: {
  label: string;
  value: ReactNode;
  color?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[8px] font-bold tracking-wider text-slate-500">
        {label}
      </p>

      <div className={`mt-1.5 text-xs font-semibold ${color}`}>{value}</div>
    </div>
  );
}

// ============================================
// MAIN DRONE TELEMETRY
// ============================================

export default function DroneTelemetry() {
  const { drones, selectedDroneId, simulationRunning, lastUpdated } =
    useDroneStore();

  // ==========================================
  // SELECTED DRONE
  // ==========================================

  const drone = useMemo(
    () =>
      drones.find((item) => item.id === selectedDroneId) ?? drones[0] ?? null,
    [drones, selectedDroneId],
  );

  const lastUpdate = new Date(lastUpdated).toLocaleTimeString();

  // ==========================================
  // EMPTY STATE
  // ==========================================

  if (!drone) {
    return (
      <Card animated={false}>
        <div className="py-12 text-center">
          <Navigation size={30} className="mx-auto mb-3 text-slate-600" />

          <p className="text-xs font-bold text-slate-300">
            NO VIRTUAL UNIT AVAILABLE
          </p>

          <p className="mt-2 text-[10px] text-slate-500">
            Initialize the virtual fleet to view aircraft telemetry.
          </p>
        </div>
      </Card>
    );
  }

  // ==========================================
  // DERIVED VALUES
  // ==========================================

  const latitude = drone.coordinates[1];
  const longitude = drone.coordinates[0];

  const batteryStatus = getBatteryStatus(drone.battery);
  const signalStatus = getSignalStatus(drone.signal);

  const compassDirection = getCompassDirection(drone.heading);

  const verticalDirection =
    drone.verticalSpeed > 0.15
      ? "ASCENDING"
      : drone.verticalSpeed < -0.15
        ? "DESCENDING"
        : "HOLDING";

  const batteryBadgeVariant =
    batteryStatus === "LOW POWER"
      ? "danger"
      : batteryStatus === "MONITOR"
        ? "warning"
        : "success";

  const signalBadgeVariant =
    signalStatus === "STRONG"
      ? "success"
      : signalStatus === "MODERATE"
        ? "warning"
        : "danger";

  const batteryBarColor =
    batteryStatus === "LOW POWER"
      ? "bg-core-red"
      : batteryStatus === "MONITOR"
        ? "bg-core-amber"
        : "bg-core-green";

  const signalBarColor =
    signalStatus === "WEAK"
      ? "bg-core-red"
      : signalStatus === "MODERATE"
        ? "bg-core-amber"
        : "bg-core-cyan";

  const isEmergency = drone.status === "EMERGENCY STOP";
  const isSystemOperational = !isEmergency;

  const gpsFix = drone.gpsSatellites >= 8 ? "3D FIX" : "WEAK FIX";

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="min-w-0 space-y-4">
      {/* ================================== */}
      {/* TELEMETRY HEADER */}
      {/* ================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={17} className="text-core-cyan" />

            <h2 className="text-xs font-bold tracking-[0.16em] text-slate-100">
              DRONE TELEMETRY
            </h2>

            <Badge variant="info">SIMULATED</Badge>
          </div>

          <p className="mt-1 text-[10px] text-slate-500">
            Virtual aircraft performance and diagnostic monitoring
          </p>
        </div>

        <div
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
            simulationRunning
              ? "border-core-green/20 bg-core-green/5"
              : "border-core-amber/20 bg-core-amber/5"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              simulationRunning
                ? "animate-pulse bg-core-green"
                : "bg-core-amber"
            }`}
          />

          <span
            className={`text-[9px] font-bold tracking-wider ${
              simulationRunning ? "text-core-green" : "text-core-amber"
            }`}
          >
            {simulationRunning ? "STREAM ACTIVE" : "STREAM PAUSED"}
          </span>
        </div>
      </div>

      {/* ================================== */}
      {/* SELECTED AIRCRAFT */}
      {/* ================================== */}

      <Card animated={false}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-core-cyan/20 bg-core-cyan/5 text-core-cyan">
              <Navigation size={21} />
            </div>

            <div className="min-w-0">
              <p className="text-[9px] font-bold tracking-wider text-slate-500">
                SELECTED VIRTUAL AIRCRAFT
              </p>

              <h3 className="mt-1 truncate text-sm font-bold tracking-wide text-slate-100">
                {drone.name}
              </h3>

              <p className="mt-1 font-mono text-[9px] text-slate-500">
                UNIT ID: {drone.id}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <Badge variant={getStatusVariant(drone.status)}>
                {drone.status}
              </Badge>

              <p className="mt-2 text-[9px] text-slate-500">
                Updated {lastUpdate}
              </p>
            </div>

            <select
              value={drone.id}
              onChange={(event) => droneActions.selectDrone(event.target.value)}
              className="max-w-[145px] rounded-lg border border-core-border bg-[#081923] px-2 py-2 text-[9px] font-semibold text-slate-200 outline-none transition-colors focus:border-core-cyan"
              aria-label="Select virtual aircraft"
            >
              {drones.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* ================================== */}
      {/* PRIMARY FLIGHT METRICS */}
      {/* ================================== */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard
          label="ALTITUDE"
          value={drone.altitude.toFixed(1)}
          unit="m"
          icon={<Gauge size={15} />}
          description="Above reference level"
          accent="cyan"
        />

        <MetricCard
          label="GROUND SPEED"
          value={drone.speed.toFixed(1)}
          unit="m/s"
          icon={<Zap size={15} />}
          description="Current virtual speed"
          accent="green"
        />

        <MetricCard
          label="HEADING"
          value={drone.heading.toFixed(0)}
          unit="°"
          icon={<Compass size={15} />}
          description={compassDirection}
          accent="purple"
        />

        <MetricCard
          label="VERTICAL SPEED"
          value={Math.abs(drone.verticalSpeed).toFixed(1)}
          unit="m/s"
          icon={
            drone.verticalSpeed >= 0 ? (
              <ArrowUp size={15} />
            ) : (
              <ArrowDown size={15} />
            )
          }
          description={verticalDirection}
          accent="amber"
        />
      </div>

      {/* ================================== */}
      {/* POWER + COMMUNICATION */}
      {/* ================================== */}

      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        {/* POWER MANAGEMENT */}

        <Card animated={false}>
          <SectionHeading
            icon={<Battery size={16} />}
            title="POWER MANAGEMENT"
            description="Virtual battery monitoring"
            action={
              <Badge variant={batteryBadgeVariant}>{batteryStatus}</Badge>
            }
          />

          <div className="mb-5 flex items-baseline gap-2">
            <span className="text-4xl font-bold tabular-nums tracking-tight text-slate-100">
              {drone.battery.toFixed(1)}
            </span>

            <span className="text-sm font-medium text-slate-500">%</span>
          </div>

          <ProgressMetric
            label="BATTERY CAPACITY"
            value={drone.battery}
            color={batteryBarColor}
            detail="Shared simulated battery state"
          />

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-core-border pt-4">
            <InfoItem
              label="POWER CONDITION"
              value={
                drone.battery < 20
                  ? "CRITICAL"
                  : drone.battery < 50
                    ? "MONITOR"
                    : "NORMAL"
              }
              color={
                drone.battery < 20
                  ? "text-core-red"
                  : drone.battery < 50
                    ? "text-core-amber"
                    : "text-core-green"
              }
            />

            <InfoItem
              label="BATTERY LEVEL"
              value={`${drone.battery.toFixed(1)}%`}
            />
          </div>
        </Card>

        {/* COMMUNICATION AND GPS */}

        <Card animated={false}>
          <SectionHeading
            icon={<Radio size={16} />}
            title="COMMUNICATION & GPS"
            description="Virtual signal and positioning status"
            action={<Badge variant={signalBadgeVariant}>{signalStatus}</Badge>}
          />

          <ProgressMetric
            label="SIGNAL STRENGTH"
            value={drone.signal}
            color={signalBarColor}
            detail="Virtual communication link"
          />

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-core-border pt-4">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-core-purple/20 bg-core-purple/10 text-core-purple">
                <Satellite size={16} />
              </div>

              <InfoItem label="GPS SATELLITES" value={drone.gpsSatellites} />
            </div>

            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-core-cyan/20 bg-core-cyan/10 text-core-cyan">
                <Waves size={16} />
              </div>

              <InfoItem
                label="GPS FIX"
                value={gpsFix}
                color={
                  drone.gpsSatellites >= 8
                    ? "text-core-green"
                    : "text-core-amber"
                }
              />
            </div>
          </div>
        </Card>
      </div>

      {/* ================================== */}
      {/* NAVIGATION + HARDWARE */}
      {/* ================================== */}

      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        {/* NAVIGATION DATA */}

        <Card animated={false}>
          <SectionHeading
            icon={<Compass size={16} />}
            title="NAVIGATION DATA"
            description="Current virtual aircraft position"
          />

          <div className="grid grid-cols-2 gap-x-4 gap-y-5">
            <InfoItem
              label="LATITUDE"
              value={`${Math.abs(latitude).toFixed(5)}°${latitude >= 0 ? " N" : " S"}`}
            />

            <InfoItem
              label="LONGITUDE"
              value={`${Math.abs(longitude).toFixed(5)}°${longitude >= 0 ? " E" : " W"}`}
            />

            <InfoItem label="DIRECTION" value={compassDirection} />

            <InfoItem
              label="POSITION STATUS"
              value={isEmergency ? "INTERRUPTED" : "VALID"}
              color={isEmergency ? "text-core-red" : "text-core-green"}
            />
          </div>

          <div className="mt-5 flex items-center gap-2 border-t border-core-border pt-4">
            <Navigation size={14} className="text-core-cyan" />

            <p className="font-mono text-[9px] text-slate-400">
              {latitude.toFixed(5)}, {longitude.toFixed(5)}
            </p>
          </div>
        </Card>

        {/* HARDWARE DIAGNOSTICS */}

        <Card animated={false}>
          <SectionHeading
            icon={<Cpu size={16} />}
            title="HARDWARE DIAGNOSTICS"
            description="Simulated component condition"
            action={
              <Badge variant={isSystemOperational ? "success" : "danger"}>
                {isSystemOperational ? "OPERATIONAL" : "STOPPED"}
              </Badge>
            }
          />

          <div className="grid grid-cols-2 gap-x-4 gap-y-5">
            <InfoItem
              label="MOTOR TEMPERATURE"
              value={
                <>
                  {drone.temperature.toFixed(1)}
                  <span className="ml-1 text-[9px] text-slate-500">°C</span>
                </>
              }
              color={
                drone.temperature >= 75
                  ? "text-core-red"
                  : drone.temperature >= 60
                    ? "text-core-amber"
                    : "text-slate-200"
              }
            />

            <InfoItem
              label="FLIGHT CONTROLLER"
              value={
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={13} />
                  {isSystemOperational ? "OPERATIONAL" : "STOPPED"}
                </span>
              }
              color={isSystemOperational ? "text-core-green" : "text-core-red"}
            />

            <InfoItem
              label="SENSOR STATUS"
              value={drone.gpsSatellites >= 8 ? "ALL NOMINAL" : "CHECK GPS"}
              color={
                drone.gpsSatellites >= 8 ? "text-core-green" : "text-core-amber"
              }
            />

            <InfoItem
              label="DATA REFRESH"
              value={
                <span className="flex items-center gap-1.5">
                  <Timer size={13} />
                  {simulationRunning ? "ACTIVE" : "PAUSED"}
                </span>
              }
            />
          </div>
        </Card>
      </div>

      {/* ================================== */}
      {/* CAMERA CONNECTION */}
      {/* ================================== */}

      <Card animated={false} className="py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-core-cyan/20 bg-core-cyan/5 text-core-cyan">
              <Camera size={16} />
            </div>

            <div>
              <p className="text-[9px] font-bold tracking-wider text-slate-300">
                CAMERA SYSTEM
              </p>

              <p className="mt-1 text-[9px] text-slate-500">
                Virtual camera connection and recording
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={drone.cameraConnected ? "success" : "neutral"}>
              {drone.cameraConnected ? "CONNECTED" : "OFFLINE"}
            </Badge>

            <Badge variant={drone.isRecording ? "danger" : "neutral"}>
              {drone.isRecording ? "RECORDING" : "NOT RECORDING"}
            </Badge>
          </div>
        </div>
      </Card>

      {/* ================================== */}
      {/* SIMULATION NOTICE */}
      {/* ================================== */}

      <div className="flex items-start gap-2 rounded-lg border border-core-amber/20 bg-core-amber/5 px-3 py-3">
        <Activity size={14} className="mt-0.5 shrink-0 text-core-amber" />

        <p className="text-[9px] leading-relaxed text-slate-400">
          DEMO TELEMETRY: All readings are generated by the local PHANTOM CORE
          simulation engine. They are not measurements from a physical drone or
          real flight-control system.
        </p>
      </div>
    </section>
  );
}
