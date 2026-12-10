import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CircuitBoard,
  Cloud,
  Cpu,
  Database,
  HardDrive,
  MemoryStick,
  Network,
  Radio,
  RefreshCw,
  Server,
  ShieldCheck,
  Signal,
  Thermometer,
  Zap,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";

// ============================================
// TYPES
// ============================================

type HealthStatus = "HEALTHY" | "WARNING" | "CRITICAL";

type ResourceColor = "cyan" | "green" | "amber" | "purple";

type ServiceState = "OPERATIONAL" | "DEGRADED" | "OFFLINE";

type EventSeverity = "INFO" | "WARNING" | "SUCCESS";

interface ResourceMetric {
  id: string;
  label: string;
  value: number;
  unit: string;
  icon: ReactNode;
  description: string;
  color: ResourceColor;
  warningAt: number;
  criticalAt: number;
}

interface ServiceStatus {
  id: string;
  name: string;
  description: string;
  status: ServiceState;
  latency: number;
  icon: ReactNode;
}

interface HealthEvent {
  id: number;
  title: string;
  description: string;
  severity: EventSeverity;
  time: string;
}

// ============================================
// INITIAL RESOURCES
// ============================================

const initialResources: ResourceMetric[] = [
  {
    id: "cpu",
    label: "CPU UTILIZATION",
    value: 34,
    unit: "%",
    icon: <Cpu size={18} />,
    description: "Simulated processing load",
    color: "cyan",
    warningAt: 75,
    criticalAt: 90,
  },
  {
    id: "memory",
    label: "MEMORY USAGE",
    value: 58,
    unit: "%",
    icon: <MemoryStick size={18} />,
    description: "Demonstration memory estimate",
    color: "purple",
    warningAt: 80,
    criticalAt: 92,
  },
  {
    id: "network",
    label: "NETWORK LOAD",
    value: 42,
    unit: "%",
    icon: <Network size={18} />,
    description: "Simulated network activity",
    color: "green",
    warningAt: 80,
    criticalAt: 95,
  },
  {
    id: "engine",
    label: "SIMULATION ENGINE",
    value: 26,
    unit: "%",
    icon: <CircuitBoard size={18} />,
    description: "Virtual engine workload",
    color: "amber",
    warningAt: 75,
    criticalAt: 90,
  },
];

// ============================================
// INITIAL SERVICES
// ============================================

const initialServices: ServiceStatus[] = [
  {
    id: "frontend",
    name: "FRONTEND APPLICATION",
    description: "React application interface",
    status: "OPERATIONAL",
    latency: 12,
    icon: <Activity size={15} />,
  },
  {
    id: "simulation",
    name: "SIMULATION ENGINE",
    description: "Local virtual data generator",
    status: "OPERATIONAL",
    latency: 18,
    icon: <CircuitBoard size={15} />,
  },
  {
    id: "telemetry",
    name: "TELEMETRY SERVICE",
    description: "Sample telemetry provider",
    status: "OPERATIONAL",
    latency: 24,
    icon: <Radio size={15} />,
  },
  {
    id: "database",
    name: "DATA STORAGE",
    description: "Local application state",
    status: "OPERATIONAL",
    latency: 8,
    icon: <Database size={15} />,
  },
  {
    id: "network",
    name: "NETWORK INTERFACE",
    description: "Browser connectivity",
    status: "OPERATIONAL",
    latency: 32,
    icon: <Signal size={15} />,
  },
  {
    id: "camera",
    name: "CAMERA SUBSYSTEM",
    description: "Synthetic camera renderer",
    status: "OPERATIONAL",
    latency: 16,
    icon: <Cloud size={15} />,
  },
];

// ============================================
// COLORS
// ============================================

const colorClasses: Record<
  ResourceColor,
  {
    text: string;
    bar: string;
    border: string;
    background: string;
  }
> = {
  cyan: {
    text: "text-core-cyan",
    bar: "bg-core-cyan",
    border: "border-core-cyan/20",
    background: "bg-core-cyan/5",
  },
  green: {
    text: "text-core-green",
    bar: "bg-core-green",
    border: "border-core-green/20",
    background: "bg-core-green/5",
  },
  amber: {
    text: "text-core-amber",
    bar: "bg-core-amber",
    border: "border-core-amber/20",
    background: "bg-core-amber/5",
  },
  purple: {
    text: "text-core-purple",
    bar: "bg-core-purple",
    border: "border-core-purple/20",
    background: "bg-core-purple/5",
  },
};

// ============================================
// HELPERS
// ============================================

function getResourceStatus(resource: ResourceMetric): HealthStatus {
  if (resource.value >= resource.criticalAt) return "CRITICAL";
  if (resource.value >= resource.warningAt) return "WARNING";
  return "HEALTHY";
}

function getHealthVariant(
  status: HealthStatus,
): "success" | "warning" | "danger" {
  if (status === "HEALTHY") return "success";
  if (status === "WARNING") return "warning";
  return "danger";
}

function getServiceVariant(
  status: ServiceState,
): "success" | "warning" | "danger" {
  if (status === "OPERATIONAL") return "success";
  if (status === "DEGRADED") return "warning";
  return "danger";
}

function getRandomChange(amount: number): number {
  return (Math.random() - 0.5) * amount;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function createHealthEvent(
  title: string,
  description: string,
  severity: EventSeverity,
): HealthEvent {
  return {
    id: Date.now() + Math.random(),
    title,
    description,
    severity,
    time: new Date().toLocaleTimeString(),
  };
}

// ============================================
// SECTION HEADER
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
// RESOURCE CARD
// ============================================

function HealthProgress({ resource }: { resource: ResourceMetric }) {
  const colors = colorClasses[resource.color];
  const status = getResourceStatus(resource);
  const progress = clamp(resource.value, 0, 100);

  const barColor =
    status === "CRITICAL"
      ? "bg-core-red"
      : status === "WARNING"
        ? "bg-core-amber"
        : colors.bar;

  return (
    <div className="rounded-xl border border-core-border bg-[#081923] p-4 transition-colors hover:border-core-cyan/20">
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg border ${colors.border} ${colors.background} ${colors.text}`}
        >
          {resource.icon}
        </div>

        <Badge variant={getHealthVariant(status)}>{status}</Badge>
      </div>

      <div className="mt-4 flex items-baseline gap-1">
        <span className="text-2xl font-bold tabular-nums text-slate-100">
          {resource.value.toFixed(0)}
        </span>

        <span className="text-xs text-slate-500">{resource.unit}</span>
      </div>

      <p className="mt-1 text-[9px] font-bold tracking-wider text-slate-300">
        {resource.label}
      </p>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-700 ${barColor}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[8px] text-slate-500">
          {resource.description}
        </span>

        <span className="shrink-0 font-mono text-[9px] text-slate-400">
          {progress.toFixed(0)}%
        </span>
      </div>
    </div>
  );
}

// ============================================
// SERVICE ROW
// ============================================

function ServiceRow({ service }: { service: ServiceStatus }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-core-border/60 py-3 last:border-0">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-core-border bg-[#081923] text-core-cyan">
          {service.icon}
        </div>

        <div className="min-w-0">
          <p className="truncate text-[9px] font-bold tracking-wider text-slate-200">
            {service.name}
          </p>

          <p className="mt-1 truncate text-[9px] text-slate-500">
            {service.description}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <Badge variant={getServiceVariant(service.status)}>
          {service.status}
        </Badge>

        <span className="font-mono text-[9px] text-slate-500">
          {service.latency} ms
        </span>
      </div>
    </div>
  );
}

// ============================================
// EVENT ROW
// ============================================

function HealthEventRow({ event }: { event: HealthEvent }) {
  const isSuccess = event.severity === "SUCCESS";
  const isWarning = event.severity === "WARNING";

  return (
    <div className="flex items-start justify-between gap-3 border-b border-core-border/60 py-3 last:border-0">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`mt-0.5 shrink-0 ${
            isSuccess
              ? "text-core-green"
              : isWarning
                ? "text-core-amber"
                : "text-core-cyan"
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 size={14} />
          ) : isWarning ? (
            <AlertTriangle size={14} />
          ) : (
            <Activity size={14} />
          )}
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-semibold text-slate-200">
            {event.title}
          </p>

          <p className="mt-1 text-[9px] leading-relaxed text-slate-500">
            {event.description}
          </p>
        </div>
      </div>

      <span className="shrink-0 font-mono text-[8px] text-slate-500">
        {event.time}
      </span>
    </div>
  );
}

// ============================================
// MAIN SYSTEM HEALTH
// ============================================

export default function SystemHealth() {
  const [resources, setResources] =
    useState<ResourceMetric[]>(initialResources);

  const [services, setServices] = useState<ServiceStatus[]>(initialServices);

  const [healthEvents, setHealthEvents] = useState<HealthEvent[]>([
    createHealthEvent(
      "System initialization complete",
      "Local dashboard health monitoring initialized.",
      "SUCCESS",
    ),
    createHealthEvent(
      "Service checks completed",
      "Demonstration service checks initialized.",
      "INFO",
    ),
  ]);

  const [isMonitoring, setIsMonitoring] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine,
  );

  const [lastCheck, setLastCheck] = useState(() => new Date());

  const refreshTimeoutRef = useRef<number | null>(null);

  // ==========================================
  // BROWSER CONNECTIVITY
  // ==========================================

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Reflect actual browser connectivity in this service row.
  useEffect(() => {
    setServices((previous) =>
      previous.map((service) =>
        service.id === "network"
          ? {
              ...service,
              status: isOnline ? "OPERATIONAL" : "OFFLINE",
              latency: isOnline ? service.latency : 0,
            }
          : service,
      ),
    );
  }, [isOnline]);

  // ==========================================
  // RESOURCE SIMULATION
  // ==========================================

  const runSimulationTick = useCallback(() => {
    setResources((previous) =>
      previous.map((resource) => ({
        ...resource,
        value: Number(
          clamp(resource.value + getRandomChange(8), 5, 100).toFixed(1),
        ),
      })),
    );

    setServices((previous) =>
      previous.map((service) => {
        if (service.id === "network" && !navigator.onLine) {
          return {
            ...service,
            status: "OFFLINE",
            latency: 0,
          };
        }

        const latency = clamp(
          service.latency + Math.round(getRandomChange(8)),
          5,
          150,
        );

        return {
          ...service,
          latency,
          status: latency > 100 ? "DEGRADED" : "OPERATIONAL",
        };
      }),
    );

    setLastCheck(new Date());
  }, []);

  useEffect(() => {
    if (!isMonitoring) return;

    const interval = window.setInterval(runSimulationTick, 3000);

    return () => window.clearInterval(interval);
  }, [isMonitoring, runSimulationTick]);

  // ==========================================
  // TIMER CLEANUP
  // ==========================================

  useEffect(() => {
    return () => {
      if (refreshTimeoutRef.current !== null) {
        window.clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, []);

  // ==========================================
  // HEALTH SUMMARY
  // ==========================================

  const healthSummary = useMemo(() => {
    const criticalResources = resources.filter(
      (resource) => getResourceStatus(resource) === "CRITICAL",
    ).length;

    const warningResources = resources.filter(
      (resource) => getResourceStatus(resource) === "WARNING",
    ).length;

    const offlineServices = services.filter(
      (service) => service.status === "OFFLINE",
    ).length;

    const degradedServices = services.filter(
      (service) => service.status === "DEGRADED",
    ).length;

    const score = clamp(
      100 -
        criticalResources * 20 -
        warningResources * 8 -
        offlineServices * 25 -
        degradedServices * 10,
      0,
      100,
    );

    const status: HealthStatus =
      criticalResources > 0 || offlineServices > 0
        ? "CRITICAL"
        : warningResources > 0 || degradedServices > 0
          ? "WARNING"
          : "HEALTHY";

    return {
      score,
      status,
      criticalResources,
      warningResources,
      offlineServices,
      degradedServices,
    };
  }, [resources, services]);

  // ==========================================
  // MANUAL HEALTH CHECK
  // ==========================================

  const handleRefresh = useCallback(() => {
    if (isRefreshing) return;

    setIsRefreshing(true);

    runSimulationTick();

    const event = createHealthEvent(
      "Manual health check completed",
      "Simulated resource values and service indicators refreshed.",
      "SUCCESS",
    );

    setHealthEvents((previous) => [event, ...previous].slice(0, 8));

    setLastCheck(new Date());

    if (refreshTimeoutRef.current !== null) {
      window.clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = window.setTimeout(() => {
      setIsRefreshing(false);
      refreshTimeoutRef.current = null;
    }, 700);
  }, [isRefreshing, runSimulationTick]);

  // ==========================================
  // MONITORING TOGGLE
  // ==========================================

  const handleMonitoringToggle = () => {
    setIsMonitoring((previous) => !previous);
  };

  const activeServices = services.filter(
    (service) => service.status === "OPERATIONAL",
  ).length;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="min-w-0 space-y-4">
      {/* ================================== */}
      {/* HEADER */}
      {/* ================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Server size={17} className="text-core-cyan" />

            <h2 className="text-xs font-bold tracking-[0.16em] text-slate-100">
              SYSTEM HEALTH
            </h2>

            <Badge variant="info">SIMULATED DIAGNOSTICS</Badge>
          </div>

          <p className="mt-1 text-[10px] text-slate-500">
            Resource utilization, service availability and diagnostics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleMonitoringToggle}
          >
            {isMonitoring ? <Activity size={13} /> : <Radio size={13} />}

            <span className="text-[9px]">
              {isMonitoring ? "PAUSE" : "RESUME"}
            </span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw
              size={13}
              className={isRefreshing ? "animate-spin" : ""}
            />

            <span className="text-[9px]">RUN CHECK</span>
          </Button>
        </div>
      </div>

      {/* ================================== */}
      {/* OVERALL HEALTH */}
      {/* ================================== */}

      <Card animated={false}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.2fr]">
          {/* HEALTH SCORE */}

          <div className="flex flex-wrap items-center gap-5">
            <div
              className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(${
                  healthSummary.status === "HEALTHY"
                    ? "#18e6a0"
                    : healthSummary.status === "WARNING"
                      ? "#ffb547"
                      : "#ff4655"
                } ${healthSummary.score}%, #1c3a4a ${healthSummary.score}% 100%)`,
              }}
            >
              <div className="absolute inset-[7px] flex flex-col items-center justify-center rounded-full bg-core-panel">
                <span className="text-3xl font-bold tabular-nums text-slate-100">
                  {healthSummary.score}
                </span>

                <span className="text-[8px] font-bold tracking-wider text-slate-500">
                  HEALTH SCORE
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-[9px] font-bold tracking-wider text-slate-500">
                OVERALL SYSTEM STATUS
              </p>

              <div className="mt-2">
                <Badge variant={getHealthVariant(healthSummary.status)}>
                  {healthSummary.status}
                </Badge>
              </div>

              <p className="mt-2 max-w-xs text-[9px] leading-relaxed text-slate-400">
                {healthSummary.status === "HEALTHY"
                  ? "All simulated resource indicators are within configured thresholds."
                  : healthSummary.status === "WARNING"
                    ? "One or more simulated indicators require attention."
                    : "One or more system indicators have reached a critical state."}
              </p>
            </div>
          </div>

          {/* SUMMARY METRICS */}

          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: "ACTIVE SERVICES",
                value: activeServices,
                total: services.length,
                icon: <CheckCircle2 size={15} />,
                color: "text-core-green",
              },
              {
                label: "WARNING RESOURCES",
                value: healthSummary.warningResources,
                icon: <AlertTriangle size={15} />,
                color: "text-core-amber",
              },
              {
                label: "CRITICAL RESOURCES",
                value: healthSummary.criticalResources,
                icon: <AlertCircle size={15} />,
                color: "text-core-red",
              },
              {
                label: "OFFLINE SERVICES",
                value: healthSummary.offlineServices,
                icon: <Cloud size={15} />,
                color: "text-core-cyan",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-core-border bg-[#081923] p-3"
              >
                <div className={item.color}>{item.icon}</div>

                <p className="mt-2 text-xl font-bold tabular-nums text-slate-100">
                  {item.value}

                  {"total" in item && (
                    <span className="text-xs text-slate-500">
                      {" "}
                      / {item.total}
                    </span>
                  )}
                </p>

                <p className="mt-1 text-[8px] font-bold tracking-wider text-slate-500">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* ================================== */}
      {/* RESOURCE UTILIZATION */}
      {/* ================================== */}

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu size={15} className="text-core-cyan" />

            <h3 className="text-[10px] font-bold tracking-wider text-slate-200">
              RESOURCE UTILIZATION
            </h3>
          </div>

          <span className="text-[9px] text-slate-500">
            {isMonitoring ? "Auto refresh: 3 seconds" : "Monitoring paused"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {resources.map((resource) => (
            <HealthProgress key={resource.id} resource={resource} />
          ))}
        </div>
      </div>

      {/* ================================== */}
      {/* SERVICES + DIAGNOSTICS */}
      {/* ================================== */}

      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        {/* SERVICE MONITOR */}

        <Card animated={false}>
          <SectionHeading
            icon={<Database size={15} />}
            title="SERVICE MONITOR"
            description="Local application service indicators"
            action={
              <Badge
                variant={
                  activeServices === services.length ? "success" : "warning"
                }
              >
                {activeServices}/{services.length} ONLINE
              </Badge>
            }
          />

          {services.map((service) => (
            <ServiceRow key={service.id} service={service} />
          ))}
        </Card>

        {/* SYSTEM DIAGNOSTICS */}

        <Card animated={false}>
          <SectionHeading
            icon={<ShieldCheck size={15} />}
            title="SYSTEM DIAGNOSTICS"
            description="Application environment checks"
          />

          <div className="space-y-4">
            {[
              {
                label: "APPLICATION RUNTIME",
                value: "ACTIVE",
                icon: <Activity size={14} />,
              },
              {
                label: "LOCAL DATA STATE",
                value: "AVAILABLE",
                icon: <HardDrive size={14} />,
              },
              {
                label: "TELEMETRY SIMULATOR",
                value: "RUNNING",
                icon: <Radio size={14} />,
              },
              {
                label: "BROWSER CONNECTIVITY",
                value: isOnline ? "ONLINE" : "OFFLINE",
                icon: <Network size={14} />,
              },
              {
                label: "HARDWARE TEMPERATURE",
                value: "NOT AVAILABLE",
                icon: <Thermometer size={14} />,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2 text-slate-400">
                  {item.icon}

                  <span className="text-[9px] font-medium">{item.label}</span>
                </div>

                <span
                  className={`text-[9px] font-bold ${
                    item.value === "OFFLINE"
                      ? "text-core-red"
                      : item.value === "NOT AVAILABLE"
                        ? "text-slate-500"
                        : "text-core-green"
                  }`}
                >
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-lg border border-core-cyan/20 bg-core-cyan/5 p-3">
            <div className="flex items-center gap-2">
              <Zap size={14} className="text-core-cyan" />

              <p className="text-[9px] font-bold tracking-wider text-core-cyan">
                LAST HEALTH CHECK
              </p>
            </div>

            <p className="mt-2 font-mono text-xs text-slate-200">
              {lastCheck.toLocaleTimeString()}
            </p>

            <p className="mt-1 text-[9px] text-slate-500">
              Local diagnostics timestamp
            </p>
          </div>
        </Card>
      </div>

      {/* ================================== */}
      {/* HEALTH EVENT HISTORY */}
      {/* ================================== */}

      <Card animated={false}>
        <SectionHeading
          icon={<Activity size={15} />}
          title="HEALTH EVENT HISTORY"
          description="Recent local diagnostic activity"
          action={<Badge variant="neutral">{healthEvents.length} EVENTS</Badge>}
        />

        <div>
          {healthEvents.map((event) => (
            <HealthEventRow key={event.id} event={event} />
          ))}
        </div>
      </Card>

      {/* ================================== */}
      {/* SIMULATION NOTICE */}
      {/* ================================== */}

      <div className="flex items-start gap-3 rounded-lg border border-core-amber/20 bg-core-amber/5 p-3">
        <AlertTriangle size={15} className="mt-0.5 shrink-0 text-core-amber" />

        <p className="text-[9px] leading-relaxed text-slate-400">
          DIAGNOSTICS SIMULATION: CPU, memory, network load, engine workload and
          service latency are demonstration values. Browser connectivity
          reflects the browser online/offline event only. No actual hardware
          performance or backend service health is being measured.
        </p>
      </div>
    </section>
  );
}
