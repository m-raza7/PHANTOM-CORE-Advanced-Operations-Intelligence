import {
  Battery,
  RadioTower,
  Plane,
  RotateCcw,
  Play,
  Pause,
  Square,
  FastForward,
  Rewind,
  Activity,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

import { useDroneStore } from "../../../store/drone.store";

import { useSimulationEngine } from "../../../simulation/hooks/useSimulationEngine";
import { useSimulationEvents } from "../../../simulation/hooks/useSimulationEvents";
import { useSimulationTelemetry } from "../../../simulation/hooks/useSimulationTelemetry";

import PageHeader from "../../../components/shared/PageHeader";
import StatCard from "../../../components/shared/StatCard";
import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";

import FlightMap from "./FlightMap";
import DroneTelemetry from "./DroneTelemetry";
import FlightControls from "./FlightControls";
import CameraPanel from "./CameraPanel";
import VoiceAssistant from "./VoiceAssistant";
import EventTimeline from "./EventTimeline";
import SystemHealth from "./SystemHealth";

// ============================================
// OPERATIONS PAGE
// ============================================

export default function OperationsPage() {
  // ==========================================
  // SHARED STATE AND SIMULATION HOOKS
  // ==========================================

  const { drones } = useDroneStore();

  const simulation = useSimulationEngine();

  const { counts } = useSimulationEvents();

  const {
    drone: selectedDrone,
    health,
    criticalIssues,
    warnings,
  } = useSimulationTelemetry();

  // ==========================================
  // FLEET STATISTICS
  // ==========================================

  const totalDrones = drones.length;

  const inFlight = drones.filter(
    (drone) => drone.status === "IN FLIGHT",
  ).length;

  const returning = drones.filter(
    (drone) => drone.status === "RETURNING",
  ).length;

  const averageBattery =
    totalDrones > 0
      ? drones.reduce((total, drone) => total + drone.battery, 0) / totalDrones
      : 0;

  // ==========================================
  // SIMULATION STATUS
  // ==========================================

  const simulationRunning = simulation.isRunning;
  const simulationPaused = simulation.isPaused;

  const simulationStatus = simulationRunning
    ? "SIMULATION RUNNING"
    : simulationPaused
      ? "SIMULATION PAUSED"
      : "SIMULATION STOPPED";

  // ==========================================
  // SIMULATION CONTROLS
  // ==========================================

  const handleStart = () => {
    if (simulationPaused) {
      simulation.resume();
      return;
    }

    simulation.start();
  };

  const handlePause = () => {
    if (simulationRunning) {
      simulation.pause();
    }
  };

  const handleStop = () => {
    simulation.stop();
  };

  const handleReset = () => {
    simulation.reset();
  };

  // ==========================================
  // SIMULATION SPEED
  // ==========================================

  const simulationSpeed = simulation.clock.speedMultiplier;

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const missionStats = [
    {
      label: "FLEET UNITS",
      value: totalDrones.toString().padStart(2, "0"),
      icon: <RadioTower size={18} />,
      variant: "cyan" as const,
      description: "Registered virtual aircraft",
    },
    {
      label: "IN FLIGHT",
      value: inFlight.toString().padStart(2, "0"),
      icon: <Plane size={18} />,
      variant: "green" as const,
      description: "Currently airborne",
    },
    {
      label: "RETURNING",
      value: returning.toString().padStart(2, "0"),
      icon: <RotateCcw size={18} />,
      variant: "amber" as const,
      description: "Returning to home position",
    },
    {
      label: "AVG. BATTERY",
      value: averageBattery.toFixed(1),
      unit: "%",
      icon: <Battery size={18} />,
      variant: "purple" as const,
      description: "Average across virtual fleet",
    },
  ];

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 pb-8 pt-5 sm:px-5 lg:px-6">
      {/* PAGE HEADER */}

      <PageHeader
        eyebrow="COMMAND CENTER / OPERATIONS"
        title="Operations Overview"
        description="Monitor virtual fleet activity, flight telemetry and simulation performance."
        icon={<RadioTower size={20} />}
        badge={<Badge variant="info">SIMULATION MODE</Badge>}
        actions={
          <div className="flex items-center gap-2 rounded-lg border border-core-green/20 bg-core-green/5 px-3 py-2">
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
              {simulationStatus}
            </span>
          </div>
        }
      />

      {/* SIMULATION CONTROL CENTER */}

      <Card animated={false} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-core-cyan/20 bg-core-cyan/10">
              <Activity size={19} className="text-core-cyan" />
            </div>

            <div>
              <h2 className="text-sm font-bold tracking-wide text-white">
                SIMULATION CONTROL
              </h2>

              <p className="mt-1 text-[10px] text-slate-500">
                Virtual environment management
              </p>
            </div>
          </div>

          <Badge
            variant={
              simulationRunning
                ? "success"
                : simulationPaused
                  ? "warning"
                  : "neutral"
            }
          >
            {simulationStatus}
          </Badge>
        </div>

        {/* SIMULATION ACTIONS */}

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={handleStart} disabled={simulationRunning}>
            <Play size={14} />
            {simulationPaused ? "Resume" : "Start"}
          </Button>

          <Button size="sm" onClick={handlePause} disabled={!simulationRunning}>
            <Pause size={14} />
            Pause
          </Button>

          <Button
            size="sm"
            onClick={handleStop}
            disabled={!simulationRunning && !simulationPaused}
          >
            <Square size={14} />
            Stop
          </Button>

          <Button size="sm" onClick={handleReset}>
            <RefreshCw size={14} />
            Reset
          </Button>
        </div>

        {/* SIMULATION INFORMATION */}

        <div className="grid grid-cols-2 gap-3 border-t border-core-border pt-4 sm:grid-cols-4">
          <div>
            <p className="text-[9px] font-bold tracking-wider text-slate-500">
              REGISTERED FLEET
            </p>

            <p className="mt-1 font-mono text-lg font-bold text-white">
              {simulation.fleetCount.toString().padStart(2, "0")}
            </p>
          </div>

          <div>
            <p className="text-[9px] font-bold tracking-wider text-slate-500">
              AIRBORNE UNITS
            </p>

            <p className="mt-1 font-mono text-lg font-bold text-core-cyan">
              {simulation.airborneCount.toString().padStart(2, "0")}
            </p>
          </div>

          <div>
            <p className="text-[9px] font-bold tracking-wider text-slate-500">
              TOTAL EVENTS
            </p>

            <p className="mt-1 font-mono text-lg font-bold text-white">
              {counts.total.toString().padStart(2, "0")}
            </p>
          </div>

          <div>
            <p className="text-[9px] font-bold tracking-wider text-slate-500">
              SIMULATION SPEED
            </p>

            <p className="mt-1 font-mono text-lg font-bold text-core-green">
              {simulationSpeed}x
            </p>
          </div>
        </div>

        {/* SPEED CONTROLS */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-core-border pt-3">
          <div>
            <p className="text-[9px] font-bold tracking-wider text-slate-400">
              TIME ACCELERATION
            </p>

            <p className="mt-1 text-[10px] text-slate-600">
              Adjust virtual simulation speed
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={simulation.decreaseSpeed}
              disabled={!simulationRunning}
            >
              <Rewind size={13} />
            </Button>

            <span className="min-w-12 text-center font-mono text-xs font-bold text-core-cyan">
              {simulationSpeed}x
            </span>

            <Button
              size="sm"
              onClick={simulation.increaseSpeed}
              disabled={!simulationRunning}
            >
              <FastForward size={13} />
            </Button>
          </div>
        </div>
      </Card>

      {/* FLEET STATISTICS */}

      <section
        aria-label="Fleet statistics"
        className="grid grid-cols-2 gap-3 xl:grid-cols-4"
      >
        {missionStats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      {/* SELECTED DRONE HEALTH */}

      {selectedDrone && health && (
        <Card animated={false} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-core-cyan" />

              <div>
                <h3 className="text-[11px] font-bold tracking-wider text-slate-200">
                  SELECTED UNIT HEALTH
                </h3>

                <p className="mt-1 text-[10px] text-slate-500">
                  {selectedDrone.name} · {selectedDrone.id}
                </p>
              </div>
            </div>

            <span className="font-mono text-xl font-bold text-core-cyan">
              {health.score}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-core-panel-light">
            <div
              className="h-full rounded-full bg-core-cyan transition-all duration-500"
              style={{
                width: `${Math.max(0, Math.min(100, health.score))}%`,
              }}
            />
          </div>

          {criticalIssues.length > 0 && (
            <div className="space-y-2">
              {criticalIssues.map((issue, index) => (
                <div
                  key={`critical-${index}`}
                  className="flex items-start gap-2 rounded-lg border border-core-red/20 bg-core-red/5 p-2"
                >
                  <AlertTriangle
                    size={14}
                    className="mt-0.5 shrink-0 text-core-red"
                  />

                  <p className="text-xs text-core-red">{issue}</p>
                </div>
              ))}
            </div>
          )}

          {warnings.length > 0 && (
            <div className="space-y-2">
              {warnings.map((warning, index) => (
                <div
                  key={`warning-${index}`}
                  className="flex items-start gap-2 rounded-lg border border-core-amber/20 bg-core-amber/5 p-2"
                >
                  <AlertTriangle
                    size={14}
                    className="mt-0.5 shrink-0 text-core-amber"
                  />

                  <p className="text-xs text-core-amber">{warning}</p>
                </div>
              ))}
            </div>
          )}

          {criticalIssues.length === 0 && warnings.length === 0 && (
            <p className="text-xs text-core-green">
              No reported health warnings for this virtual unit.
            </p>
          )}
        </Card>
      )}

      {/* LIVE FLIGHT MAP */}

      <section className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[11px] font-bold tracking-[0.16em] text-slate-200">
              LIVE FLEET OPERATIONS
            </h2>

            <p className="mt-1 text-[10px] text-slate-500">
              Virtual aircraft positions and operational overview
            </p>
          </div>

          <Badge variant="success">
            {totalDrones.toString().padStart(2, "0")} UNITS REGISTERED
          </Badge>
        </div>

        <div className="min-w-0">
          <FlightMap />
        </div>
      </section>

      {/* TELEMETRY + SYSTEM HEALTH */}

      <section className="grid min-w-0 grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.85fr)]">
        <div className="min-w-0">
          <DroneTelemetry />
        </div>

        <div className="min-w-0">
          <SystemHealth />
        </div>
      </section>

      {/* FLIGHT CONTROL CENTER */}

      <section className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[11px] font-bold tracking-[0.16em] text-slate-200">
              FLIGHT OPERATIONS CENTER
            </h2>

            <p className="mt-1 text-[10px] text-slate-500">
              Virtual flight commands, navigation and flight parameters
            </p>
          </div>

          <Badge variant="info">LOCAL CONTROLS</Badge>
        </div>

        <FlightControls />
      </section>

      {/* CAMERA + VOICE ASSISTANT */}

      <section className="min-w-0 space-y-3">
        <div>
          <h2 className="text-[11px] font-bold tracking-[0.16em] text-slate-200">
            VISUAL INTELLIGENCE
          </h2>

          <p className="mt-1 text-[10px] text-slate-500">
            Virtual camera monitoring and assistant interface
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1.4fr)_minmax(340px,0.8fr)]">
          <div className="min-w-0">
            <CameraPanel />
          </div>

          <div className="min-w-0">
            <VoiceAssistant />
          </div>
        </div>
      </section>

      {/* EVENT TIMELINE */}

      <section className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[11px] font-bold tracking-[0.16em] text-slate-200">
              OPERATIONAL ACTIVITY
            </h2>

            <p className="mt-1 text-[10px] text-slate-500">
              Virtual fleet events, system notifications and command history
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="danger">{counts.critical} CRITICAL</Badge>

            <Badge variant="warning">{counts.warning} WARNINGS</Badge>
          </div>
        </div>

        <EventTimeline />
      </section>

      {/* SIMULATION FOOTER */}

      <Card animated={false} className="border-core-cyan/10 py-4">
        <div className="flex flex-wrap items-center justify-center gap-3 text-center">
          <div className="flex items-center gap-2">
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
              SIMULATION ENGINE
            </span>
          </div>

          <span className="hidden text-core-border sm:inline">|</span>

          <span className="text-[9px] tracking-wider text-slate-500">
            PHANTOM CORE · ADVANCED OPERATIONS INTELLIGENCE
          </span>

          <span className="hidden text-core-border sm:inline">|</span>

          <Badge variant="info">LOCAL ENVIRONMENT</Badge>
        </div>

        <p className="mt-3 text-center text-[9px] leading-relaxed text-slate-600">
          All aircraft positions, telemetry, camera visuals and commands are
          simulated. No physical aircraft or flight controller is connected.
        </p>
      </Card>
    </div>
  );
}
