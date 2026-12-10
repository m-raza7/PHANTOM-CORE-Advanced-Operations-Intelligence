import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Gauge,
  Home,
  Navigation,
  Pause,
  PlaneLanding,
  PlaneTakeoff,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  TriangleAlert,
  Zap,
  CircleStop,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";
import Modal from "../../../components/ui/Modal";

import {
  droneActions,
  useDroneStore,
  type DroneCommand,
  type EventSeverity,
} from "../../../store/drone.store";

type FlightMode = "STABILIZE" | "ALTITUDE HOLD" | "POSITION HOLD";

type SelectedCommand = "TAKEOFF" | "LAND" | "RETURN" | "EMERGENCY";

interface CommandLog {
  id: number;
  command: string;
  time: string;
  status: "SUCCESS" | "WARNING" | "BLOCKED";
}

const MAX_ALTITUDE = 120;
const MAX_SPEED = 20;

const initialLogs: CommandLog[] = [
  {
    id: 1,
    command: "Virtual flight controller initialized",
    time: "14:30:12",
    status: "SUCCESS",
  },
  {
    id: 2,
    command: "Safety checks completed",
    time: "14:30:13",
    status: "SUCCESS",
  },
];

export default function FlightControls() {
  const { drones, selectedDroneId } = useDroneStore();

  const drone = useMemo(
    () => drones.find((item) => item.id === selectedDroneId) ?? drones[0],
    [drones, selectedDroneId],
  );

  const [selectedCommand, setSelectedCommand] =
    useState<SelectedCommand | null>(null);

  const [logs, setLogs] = useState<CommandLog[]>(initialLogs);

  if (!drone) {
    return (
      <Card animated={false}>
        <div className="py-8 text-center">
          <TriangleAlert className="mx-auto mb-3 text-core-amber" size={24} />
          <p className="text-sm font-semibold text-slate-200">
            No virtual aircraft available
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Initialize the simulation to access flight controls.
          </p>
        </div>
      </Card>
    );
  }

  const flightState = drone.status === "STANDBY" ? "GROUNDED" : drone.status;

  const isFlying =
    drone.status === "IN FLIGHT" ||
    drone.status === "HOLDING" ||
    drone.status === "RETURNING";

  const isGrounded = drone.status === "STANDBY";

  const canAdjustFlight =
    drone.status === "IN FLIGHT" || drone.status === "HOLDING";

  const flightMode: FlightMode =
    drone.flightMode === "HOLD"
      ? "POSITION HOLD"
      : drone.flightMode === "AUTO"
        ? "ALTITUDE HOLD"
        : "STABILIZE";

  const addLog = (
    command: string,
    status: CommandLog["status"] = "SUCCESS",
  ) => {
    const newLog: CommandLog = {
      id: Date.now() + Math.random(),
      command,
      time: new Date().toLocaleTimeString(),
      status,
    };

    setLogs((previous) => [newLog, ...previous].slice(0, 8));
  };

  const addStoreEvent = (
    title: string,
    description: string,
    severity: EventSeverity = "INFO",
  ) => {
    droneActions.addEvent(drone.id, title, description, severity);
  };

  const executeStoreCommand = (command: DroneCommand) => {
    droneActions.executeCommand(drone.id, command);
  };

  const executeCommand = () => {
    if (!selectedCommand) return;

    switch (selectedCommand) {
      case "TAKEOFF": {
        if (!isGrounded) {
          addLog("Takeoff rejected: virtual unit is not grounded", "BLOCKED");
          break;
        }

        executeStoreCommand("TAKEOFF");
        addLog(`${drone.id}: virtual takeoff initiated`);
        break;
      }

      case "LAND": {
        if (!isFlying) {
          addLog("Landing rejected: virtual unit is not airborne", "BLOCKED");
          break;
        }

        executeStoreCommand("LAND");
        addLog(`${drone.id}: virtual landing command executed`);
        break;
      }

      case "RETURN": {
        if (!isFlying || drone.status === "RETURNING") {
          addLog("Return rejected: virtual unit cannot return", "BLOCKED");
          break;
        }

        executeStoreCommand("RETURN");
        addLog(`${drone.id}: return-to-home initiated`);
        break;
      }

      case "EMERGENCY": {
        executeStoreCommand("EMERGENCY STOP");
        addLog(`${drone.id}: virtual emergency stop activated`, "WARNING");
        break;
      }
    }

    setSelectedCommand(null);
  };

  const adjustAltitude = (value: number) => {
    if (!canAdjustFlight) {
      addLog("Altitude adjustment blocked in current state", "BLOCKED");
      return;
    }

    const next = Math.min(MAX_ALTITUDE, Math.max(0, value));

    droneActions.setAltitude(drone.id, next);

    addLog(`Virtual altitude target adjusted to ${next} m`);
    addStoreEvent(
      "Altitude adjusted",
      `${drone.name} altitude target changed to ${next} m.`,
    );
  };

  const adjustSpeed = (value: number) => {
    if (!canAdjustFlight) {
      addLog("Speed adjustment blocked in current state", "BLOCKED");
      return;
    }

    const next = Math.min(MAX_SPEED, Math.max(0, value));

    droneActions.setSpeed(drone.id, next);

    addLog(`Virtual speed target adjusted to ${next.toFixed(1)} m/s`);
    addStoreEvent(
      "Speed adjusted",
      `${drone.name} speed target changed to ${next.toFixed(1)} m/s.`,
    );
  };

  const adjustHeading = (value: number) => {
    if (!canAdjustFlight) {
      addLog("Heading adjustment blocked in current state", "BLOCKED");
      return;
    }

    const next = (drone.heading + value + 360) % 360;

    droneActions.setHeading(drone.id, next);

    addLog(`Virtual heading adjusted to ${next}°`);
    addStoreEvent(
      "Heading adjusted",
      `${drone.name} heading changed to ${next} degrees.`,
    );
  };

  const toggleHold = () => {
    if (drone.status === "IN FLIGHT") {
      executeStoreCommand("HOLD");
      addLog("Virtual position hold enabled");
    } else if (drone.status === "HOLDING") {
      executeStoreCommand("RESUME");
      addLog("Virtual flight resumed");
    }
  };

  const changeFlightMode = (mode: FlightMode) => {
    const storeMode =
      mode === "POSITION HOLD"
        ? "HOLD"
        : mode === "ALTITUDE HOLD"
          ? "AUTO"
          : "MANUAL";

    droneActions.updateDrone(drone.id, (current) => ({
      ...current,
      flightMode: storeMode,
    }));

    addLog(`Virtual flight mode changed to ${mode}`);

    addStoreEvent(
      "Flight mode changed",
      `${drone.name} flight mode changed to ${mode}.`,
    );

    if (mode === "POSITION HOLD" && drone.status === "IN FLIGHT") {
      executeStoreCommand("HOLD");
      addLog("Position hold automatically enabled");
    }
  };

  const resetSimulation = () => {
    droneActions.resetStore();
    setSelectedCommand(null);
    setLogs([
      {
        id: Date.now(),
        command: "Complete virtual fleet simulation reset",
        time: new Date().toLocaleTimeString(),
        status: "SUCCESS",
      },
    ]);
  };

  const statusVariant =
    drone.status === "IN FLIGHT" || drone.status === "HOLDING"
      ? "success"
      : drone.status === "RETURNING"
        ? "warning"
        : drone.status === "EMERGENCY STOP"
          ? "danger"
          : "neutral";

  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal size={17} className="text-core-cyan" />

            <h2 className="text-xs font-bold tracking-[0.16em] text-slate-100">
              FLIGHT CONTROLS
            </h2>

            <Badge variant="info">VIRTUAL CONTROLS</Badge>
          </div>

          <p className="mt-1 text-[10px] text-slate-500">
            Controlling {drone.name} · {drone.id}
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={resetSimulation}
          className="!px-3 !py-2"
        >
          <RotateCcw size={13} />
          <span className="text-[9px]">RESET SIMULATION</span>
        </Button>
      </div>

      {/* Safety banner */}
      <div className="flex items-start gap-3 rounded-lg border border-core-amber/20 bg-core-amber/5 p-3">
        <ShieldAlert size={17} className="mt-0.5 shrink-0 text-core-amber" />

        <div>
          <p className="text-[10px] font-bold tracking-wider text-core-amber">
            SIMULATION ONLY
          </p>

          <p className="mt-1 text-[9px] leading-relaxed text-slate-400">
            These controls modify local virtual state only. They do not send
            commands to real aircraft, motors, or flight controllers.
          </p>
        </div>
      </div>

      {/* Current flight state */}
      <Card animated={false}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[9px] font-bold tracking-wider text-slate-500">
              CURRENT FLIGHT STATE
            </p>

            <div className="mt-2 flex items-center gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-lg border ${
                  drone.status === "EMERGENCY STOP"
                    ? "border-core-red/30 bg-core-red/10 text-core-red"
                    : "border-core-cyan/20 bg-core-cyan/5 text-core-cyan"
                }`}
              >
                <Navigation size={20} />
              </div>

              <div>
                <h3 className="text-lg font-bold tracking-wider text-slate-100">
                  {flightState}
                </h3>

                <p className="mt-1 text-[9px] text-slate-500">
                  Virtual aircraft · {drone.id}
                </p>
              </div>
            </div>
          </div>

          <Badge variant={statusVariant}>{flightState}</Badge>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-core-border pt-4">
          <div>
            <p className="text-[9px] text-slate-500">ALTITUDE</p>
            <p className="mt-1 text-lg font-bold text-slate-100">
              {drone.altitude}
              <span className="ml-1 text-[10px] text-slate-500">m</span>
            </p>
          </div>

          <div>
            <p className="text-[9px] text-slate-500">SPEED</p>
            <p className="mt-1 text-lg font-bold text-slate-100">
              {drone.speed.toFixed(1)}
              <span className="ml-1 text-[10px] text-slate-500">m/s</span>
            </p>
          </div>

          <div>
            <p className="text-[9px] text-slate-500">HEADING</p>
            <p className="mt-1 text-lg font-bold text-slate-100">
              {drone.heading}
              <span className="ml-1 text-[10px] text-slate-500">°</span>
            </p>
          </div>
        </div>
      </Card>

      {/* Main controls */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card animated={false}>
          <div className="mb-5 flex items-center gap-2">
            <PlaneTakeoff size={16} className="text-core-cyan" />

            <h3 className="text-[10px] font-bold tracking-wider text-slate-200">
              FLIGHT COMMANDS
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="primary"
              disabled={!isGrounded}
              onClick={() => setSelectedCommand("TAKEOFF")}
              className="min-h-14 justify-center"
            >
              <PlaneTakeoff size={17} />
              <span>TAKEOFF</span>
            </Button>

            <Button
              variant="secondary"
              disabled={!isFlying}
              onClick={() => setSelectedCommand("LAND")}
              className="min-h-14 justify-center"
            >
              <PlaneLanding size={17} />
              <span>LAND</span>
            </Button>

            <Button
              variant="secondary"
              disabled={!isFlying || drone.status === "RETURNING"}
              onClick={() => setSelectedCommand("RETURN")}
              className="min-h-14 justify-center"
            >
              <Home size={17} />
              <span>RETURN HOME</span>
            </Button>

            <Button
              variant="danger"
              disabled={drone.status === "EMERGENCY STOP"}
              onClick={() => setSelectedCommand("EMERGENCY")}
              className="min-h-14 justify-center"
            >
              <CircleStop size={17} />
              <span>EMERGENCY STOP</span>
            </Button>
          </div>

          <div className="mt-5 border-t border-core-border pt-4">
            <Button
              variant="secondary"
              disabled={
                drone.status !== "IN FLIGHT" && drone.status !== "HOLDING"
              }
              onClick={toggleHold}
            >
              <Pause size={15} />

              {drone.status === "HOLDING"
                ? "RESUME VIRTUAL FLIGHT"
                : "ENABLE POSITION HOLD"}
            </Button>
          </div>
        </Card>

        {/* Directional controls */}
        <Card animated={false}>
          <div className="mb-5 flex items-center gap-2">
            <Compass size={16} className="text-core-cyan" />

            <h3 className="text-[10px] font-bold tracking-wider text-slate-200">
              DIRECTIONAL CONTROLS
            </h3>
          </div>

          <div className="mx-auto grid max-w-[220px] grid-cols-3 gap-2">
            <div />

            <Button
              variant="secondary"
              disabled={!canAdjustFlight}
              onClick={() => adjustHeading(10)}
              className="!h-14 !justify-center"
              title="Rotate heading clockwise"
            >
              <ArrowUp size={19} />
            </Button>

            <div />

            <Button
              variant="secondary"
              disabled={!canAdjustFlight}
              onClick={() => adjustHeading(-10)}
              className="!h-14 !justify-center"
              title="Rotate heading counterclockwise"
            >
              <ArrowLeft size={19} />
            </Button>

            <div className="flex h-14 items-center justify-center rounded-lg border border-core-cyan/20 bg-core-cyan/5 text-core-cyan">
              <Navigation size={20} />
            </div>

            <Button
              variant="secondary"
              disabled={!canAdjustFlight}
              onClick={() => adjustHeading(10)}
              className="!h-14 !justify-center"
              title="Rotate heading clockwise"
            >
              <ArrowRight size={19} />
            </Button>

            <div />

            <Button
              variant="secondary"
              disabled={!canAdjustFlight}
              onClick={() => adjustHeading(-10)}
              className="!h-14 !justify-center"
              title="Rotate heading counterclockwise"
            >
              <ArrowDown size={19} />
            </Button>

            <div />
          </div>

          <p className="mt-4 text-center text-[9px] text-slate-500">
            Direction buttons adjust the virtual heading in 10° increments.
          </p>
        </Card>
      </div>

      {/* Flight parameters */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card animated={false}>
          <div className="mb-5 flex items-center gap-2">
            <Gauge size={16} className="text-core-cyan" />

            <h3 className="text-[10px] font-bold tracking-wider text-slate-200">
              FLIGHT PARAMETERS
            </h3>
          </div>

          <div className="space-y-6">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <label className="text-[10px] font-semibold text-slate-300">
                  TARGET ALTITUDE
                </label>

                <span className="font-mono text-xs font-bold text-core-cyan">
                  {drone.altitude} m
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={MAX_ALTITUDE}
                step={5}
                value={Math.min(MAX_ALTITUDE, drone.altitude)}
                disabled={!canAdjustFlight}
                onChange={(event) => adjustAltitude(Number(event.target.value))}
                className="w-full accent-cyan-400 disabled:opacity-40"
              />

              <div className="mt-2 flex justify-between text-[9px] text-slate-500">
                <span>0 m</span>
                <span>{MAX_ALTITUDE} m</span>
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <label className="text-[10px] font-semibold text-slate-300">
                  TARGET SPEED
                </label>

                <span className="font-mono text-xs font-bold text-core-green">
                  {drone.speed.toFixed(1)} m/s
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={MAX_SPEED}
                step={0.5}
                value={Math.min(MAX_SPEED, drone.speed)}
                disabled={!canAdjustFlight}
                onChange={(event) => adjustSpeed(Number(event.target.value))}
                className="w-full accent-emerald-400 disabled:opacity-40"
              />

              <div className="mt-2 flex justify-between text-[9px] text-slate-500">
                <span>0 m/s</span>
                <span>{MAX_SPEED} m/s</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Flight mode */}
        <Card animated={false}>
          <div className="mb-5 flex items-center gap-2">
            <Zap size={16} className="text-core-amber" />

            <h3 className="text-[10px] font-bold tracking-wider text-slate-200">
              FLIGHT MODE
            </h3>
          </div>

          <div className="space-y-2">
            {(
              ["STABILIZE", "ALTITUDE HOLD", "POSITION HOLD"] as FlightMode[]
            ).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => changeFlightMode(mode)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-3 text-left transition-colors ${
                  flightMode === mode
                    ? "border-core-cyan/40 bg-core-cyan/10 text-core-cyan"
                    : "border-core-border bg-[#081923] text-slate-400 hover:border-core-cyan/20"
                }`}
              >
                <span className="text-[10px] font-bold tracking-wider">
                  {mode}
                </span>

                {flightMode === mode && <Badge variant="info">SELECTED</Badge>}
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-2 border-t border-core-border pt-4">
            <ShieldCheck size={15} className="text-core-green" />

            <p className="text-[9px] text-slate-400">
              Virtual control state is active locally.
            </p>
          </div>
        </Card>
      </div>

      {/* Command history */}
      <Card animated={false}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-core-cyan" />

            <h3 className="text-[10px] font-bold tracking-wider text-slate-200">
              COMMAND HISTORY
            </h3>
          </div>

          <Badge variant="neutral">{logs.length} EVENTS</Badge>
        </div>

        <div className="space-y-3">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-core-border/60 pb-3 last:border-0 last:pb-0"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    log.status === "SUCCESS"
                      ? "bg-core-green"
                      : log.status === "WARNING"
                        ? "bg-core-amber"
                        : "bg-core-red"
                  }`}
                />

                <p className="truncate text-[10px] text-slate-300">
                  {log.command}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Badge
                  variant={
                    log.status === "SUCCESS"
                      ? "success"
                      : log.status === "WARNING"
                        ? "warning"
                        : "danger"
                  }
                >
                  {log.status}
                </Badge>

                <span className="font-mono text-[9px] text-slate-500">
                  {log.time}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Confirmation modal */}
      <Modal
        isOpen={selectedCommand !== null}
        onClose={() => setSelectedCommand(null)}
        title={
          selectedCommand === "EMERGENCY"
            ? "Confirm Emergency Stop"
            : `Confirm ${selectedCommand ?? "Command"}`
        }
        description="This action changes the virtual flight state only."
        variant={selectedCommand === "EMERGENCY" ? "danger" : "warning"}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setSelectedCommand(null)}
            >
              CANCEL
            </Button>

            <Button
              variant={selectedCommand === "EMERGENCY" ? "danger" : "primary"}
              onClick={executeCommand}
            >
              CONFIRM COMMAND
            </Button>
          </div>
        }
      >
        <div className="flex items-start gap-3 rounded-lg border border-core-amber/20 bg-core-amber/5 p-3">
          <TriangleAlert
            size={18}
            className="mt-0.5 shrink-0 text-core-amber"
          />

          <p className="text-xs leading-relaxed text-slate-300">
            {selectedCommand === "EMERGENCY"
              ? `The virtual aircraft ${drone.id} will enter EMERGENCY STOP. Its simulated altitude and speed will be reset.`
              : `You are about to execute the virtual ${selectedCommand?.toLowerCase()} command for ${drone.id}.`}
          </p>
        </div>
      </Modal>
    </section>
  );
}
