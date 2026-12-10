import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  Camera,
  CameraOff,
  Crosshair,
  Grid2X2,
  Maximize,
  Minimize,
  Moon,
  Pause,
  Play,
  Radio,
  Sun,
  Thermometer,
  Video,
  VideoOff,
  ZoomIn,
  ZoomOut,
  Focus,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";

// ============================================
// TYPES
// ============================================

type CameraMode = "EO" | "IR" | "NIGHT";

interface CameraModeConfig {
  id: CameraMode;
  label: string;
  description: string;
  icon: ReactNode;
}

// ============================================
// CAMERA MODES
// ============================================

const cameraModes: CameraModeConfig[] = [
  {
    id: "EO",
    label: "ELECTRO-OPTICAL",
    description: "Standard visual simulation",
    icon: <Sun size={14} />,
  },
  {
    id: "IR",
    label: "THERMAL / IR",
    description: "Thermal-style color simulation",
    icon: <Thermometer size={14} />,
  },
  {
    id: "NIGHT",
    label: "NIGHT VISION",
    description: "Low-light green simulation",
    icon: <Moon size={14} />,
  },
];

// ============================================
// TIME FORMATTER
// ============================================

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds,
  ).padStart(2, "0")}`;
}

// ============================================
// CAMERA PANEL
// ============================================

export default function CameraPanel() {
  const [cameraMode, setCameraMode] = useState<CameraMode>("EO");

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [recordingTime, setRecordingTime] = useState(0);
  const [zoom, setZoom] = useState(1);

  const [showGrid, setShowGrid] = useState(true);
  const [showCrosshair, setShowCrosshair] = useState(true);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [snapshotCount, setSnapshotCount] = useState(0);
  const [cameraOnline, setCameraOnline] = useState(true);

  const cameraContainerRef = useRef<HTMLDivElement | null>(null);

  // ==========================================
  // RECORDING TIMER
  // ==========================================

  useEffect(() => {
    if (!isRecording || isPaused) return;

    const interval = window.setInterval(() => {
      setRecordingTime((previous) => previous + 1);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRecording, isPaused]);

  // ==========================================
  // FULLSCREEN LISTENER
  // ==========================================

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  // ==========================================
  // RECORDING CONTROLS
  // ==========================================

  const toggleRecording = () => {
    if (!cameraOnline) return;

    if (isRecording) {
      setIsRecording(false);
      setIsPaused(false);
      return;
    }

    setRecordingTime(0);
    setIsRecording(true);
    setIsPaused(false);
  };

  const togglePause = () => {
    if (!isRecording) return;

    setIsPaused((previous) => !previous);
  };

  // ==========================================
  // SNAPSHOT
  // ==========================================

  const captureSnapshot = () => {
    if (!cameraOnline) return;

    setSnapshotCount((previous) => previous + 1);
  };

  // ==========================================
  // CAMERA CONNECTION
  // ==========================================

  const toggleCameraConnection = () => {
    if (cameraOnline) {
      setCameraOnline(false);
      setIsRecording(false);
      setIsPaused(false);
    } else {
      setCameraOnline(true);
    }
  };

  // ==========================================
  // FULLSCREEN
  // ==========================================

  const toggleFullscreen = async () => {
    const container = cameraContainerRef.current;

    if (!container) return;

    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be unavailable in some browser environments.
    }
  };

  // ==========================================
  // CAMERA MODE CLASS
  // ==========================================

  const modeClass = {
    EO: "camera-mode-eo",
    IR: "camera-mode-ir",
    NIGHT: "camera-mode-night",
  }[cameraMode];

  // ==========================================
  // ZOOM CONTROLS
  // ==========================================

  const decreaseZoom = () => {
    setZoom((value) => Math.max(1, value - 0.5));
  };

  const increaseZoom = () => {
    setZoom((value) => Math.min(4, value + 0.5));
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="space-y-4">
      {/* ================================== */}
      {/* CAMERA HEADER */}
      {/* ================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Camera size={17} className="text-core-cyan" />

            <h2 className="text-xs font-bold tracking-[0.16em] text-slate-100">
              CAMERA SYSTEM
            </h2>

            <Badge variant="info">VIRTUAL FEED</Badge>
          </div>

          <p className="mt-1 text-[10px] text-slate-500">
            Simulated onboard camera interface
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              cameraOnline ? "animate-pulse bg-core-green" : "bg-core-red"
            }`}
          />

          <span
            className={`text-[9px] font-bold tracking-wider ${
              cameraOnline ? "text-core-green" : "text-core-red"
            }`}
          >
            {cameraOnline ? "CAMERA ONLINE" : "CAMERA OFFLINE"}
          </span>
        </div>
      </div>

      {/* ================================== */}
      {/* MAIN CAMERA CARD */}
      {/* ================================== */}

      <Card animated={false} className="overflow-hidden !p-0">
        {/* CAMERA TOOLBAR */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-core-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Radio size={14} className="text-core-cyan" />

            <span className="text-[10px] font-bold tracking-wider text-slate-200">
              PC-001 / CAM-01
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isRecording && (
              <span className="flex items-center gap-2 rounded-md border border-core-red/20 bg-core-red/10 px-2 py-1">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-core-red" />

                <span className="font-mono text-[9px] font-bold text-core-red">
                  REC {formatTime(recordingTime)}
                </span>
              </span>
            )}

            <Badge
              variant={
                !cameraOnline ? "danger" : isPaused ? "warning" : "success"
              }
            >
              {!cameraOnline ? "OFFLINE" : isPaused ? "PAUSED" : "SIMULATION"}
            </Badge>
          </div>
        </div>

        {/* ================================== */}
        {/* CAMERA VIEWPORT */}
        {/* ================================== */}

        <div
          ref={cameraContainerRef}
          className={`relative min-h-[300px] overflow-hidden bg-[#07120f] sm:min-h-[440px] ${modeClass}`}
        >
          {/* SYNTHETIC CAMERA SCENE */}

          <div
            className="camera-scene absolute inset-0 transition-transform duration-300"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: "center center",
            }}
          >
            <div className="camera-sky" />
            <div className="camera-horizon" />

            <div className="camera-terrain" />
            <div className="camera-terrain-back" />

            <div className="camera-landmark camera-landmark-one" />
            <div className="camera-landmark camera-landmark-two" />
            <div className="camera-landmark camera-landmark-three" />

            <div className="camera-ground-lines" />

            <div className="camera-scanline" />
          </div>

          {/* CAMERA OVERLAYS */}

          <div className="pointer-events-none absolute inset-0 z-10">
            {showGrid && <div className="camera-grid absolute inset-0" />}

            {showCrosshair && (
              <div className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
                <div className="absolute h-full w-px bg-core-cyan/60" />

                <div className="absolute h-px w-full bg-core-cyan/60" />

                <div className="h-5 w-5 rounded-full border border-core-cyan/80" />

                <div className="absolute -left-1 -top-1 h-3 w-3 border-l border-t border-core-cyan" />

                <div className="absolute -right-1 -top-1 h-3 w-3 border-r border-t border-core-cyan" />

                <div className="absolute -bottom-1 -left-1 h-3 w-3 border-b border-l border-core-cyan" />

                <div className="absolute -bottom-1 -right-1 h-3 w-3 border-b border-r border-core-cyan" />
              </div>
            )}
          </div>

          {/* TOP TELEMETRY OVERLAY */}

          <div className="absolute left-3 right-3 top-3 z-20 flex items-start justify-between gap-3">
            <div className="space-y-1 rounded-md border border-white/10 bg-black/50 p-2 backdrop-blur-sm">
              <p className="font-mono text-[9px] font-bold text-core-green">
                PHANTOM CORE
              </p>

              <p className="font-mono text-[8px] text-slate-300">
                CAMERA FEED · SIMULATED
              </p>

              <p className="font-mono text-[8px] text-slate-400">UNIT PC-001</p>
            </div>

            <div className="space-y-1 rounded-md border border-white/10 bg-black/50 p-2 text-right backdrop-blur-sm">
              <p className="font-mono text-[9px] text-core-cyan">ALT 120.5 M</p>

              <p className="font-mono text-[9px] text-slate-300">
                SPD 12.4 M/S
              </p>

              <p className="font-mono text-[9px] text-slate-300">HDG 085°</p>
            </div>
          </div>

          {/* CAMERA OFFLINE OVERLAY */}

          {!cameraOnline && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80">
              <div className="text-center">
                <CameraOff size={32} className="mx-auto mb-3 text-core-red" />

                <p className="text-xs font-bold tracking-widest text-core-red">
                  CAMERA SIGNAL LOST
                </p>

                <p className="mt-2 text-[10px] text-slate-400">
                  Virtual camera is disabled.
                </p>
              </div>
            </div>
          )}

          {/* RECORDING PAUSED OVERLAY */}

          {isPaused && cameraOnline && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/30">
              <div className="rounded-lg border border-white/20 bg-black/60 px-5 py-3 text-center backdrop-blur-md">
                <Pause size={20} className="mx-auto mb-2 text-core-amber" />

                <p className="text-xs font-bold tracking-widest text-white">
                  RECORDING PAUSED
                </p>
              </div>
            </div>
          )}

          {/* BOTTOM TELEMETRY */}

          <div className="absolute bottom-3 left-3 right-3 z-20 flex items-end justify-between gap-3">
            <div className="rounded-md border border-white/10 bg-black/50 p-2 backdrop-blur-sm">
              <p className="font-mono text-[8px] text-slate-400">SENSOR MODE</p>

              <p className="mt-1 text-[10px] font-bold text-core-green">
                {cameraMode}
              </p>
            </div>

            <div className="rounded-md border border-white/10 bg-black/50 p-2 text-right backdrop-blur-sm">
              <p className="font-mono text-[8px] text-slate-400">
                DIGITAL ZOOM
              </p>

              <p className="mt-1 font-mono text-[10px] font-bold text-core-cyan">
                {zoom.toFixed(1)}X
              </p>
            </div>
          </div>

          {/* FULLSCREEN BUTTON */}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="absolute bottom-16 right-3 z-30 rounded-md border border-white/20 bg-black/50 p-2 text-white backdrop-blur-sm transition hover:bg-black/80"
            title="Toggle fullscreen"
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>
        </div>

        {/* ================================== */}
        {/* CAMERA MODES AND ACTIONS */}
        {/* ================================== */}

        <div className="grid grid-cols-1 gap-4 border-t border-core-border bg-[#081923] p-4 lg:grid-cols-2">
          {/* CAMERA MODES */}

          <div>
            <p className="mb-3 text-[9px] font-bold tracking-wider text-slate-500">
              CAMERA MODES
            </p>

            <div className="grid grid-cols-3 gap-2">
              {cameraModes.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  disabled={!cameraOnline}
                  onClick={() => setCameraMode(mode.id)}
                  className={`flex min-h-16 flex-col items-center justify-center gap-2 rounded-lg border p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    cameraMode === mode.id
                      ? "border-core-cyan/40 bg-core-cyan/10 text-core-cyan"
                      : "border-core-border bg-core-panel text-slate-400 hover:border-core-cyan/20"
                  }`}
                >
                  {mode.icon}

                  <span className="text-[9px] font-bold">{mode.id}</span>
                </button>
              ))}
            </div>

            <p className="mt-2 text-[9px] text-slate-500">
              {cameraModes.find((mode) => mode.id === cameraMode)?.description}
            </p>
          </div>

          {/* CAMERA ACTIONS */}

          <div>
            <p className="mb-3 text-[9px] font-bold tracking-wider text-slate-500">
              CAMERA ACTIONS
            </p>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={isRecording ? "danger" : "primary"}
                disabled={!cameraOnline}
                onClick={toggleRecording}
                className="justify-center"
              >
                {isRecording ? <VideoOff size={14} /> : <Video size={14} />}

                <span className="text-[9px]">
                  {isRecording ? "STOP REC" : "START REC"}
                </span>
              </Button>

              <Button
                variant="secondary"
                disabled={!cameraOnline}
                onClick={captureSnapshot}
                className="justify-center"
              >
                <Camera size={14} />

                <span className="text-[9px]">SNAPSHOT</span>
              </Button>

              <Button
                variant="secondary"
                disabled={!isRecording || !cameraOnline}
                onClick={togglePause}
                className="justify-center"
              >
                {isPaused ? <Play size={14} /> : <Pause size={14} />}

                <span className="text-[9px]">
                  {isPaused ? "RESUME" : "PAUSE"}
                </span>
              </Button>

              <Button
                variant="secondary"
                onClick={toggleCameraConnection}
                className="justify-center"
              >
                {cameraOnline ? <CameraOff size={14} /> : <Camera size={14} />}

                <span className="text-[9px]">
                  {cameraOnline ? "DISCONNECT" : "RECONNECT"}
                </span>
              </Button>
            </div>
          </div>
        </div>

        {/* ================================== */}
        {/* ZOOM AND OVERLAY CONTROLS */}
        {/* ================================== */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-core-border px-4 py-3">
          {/* ZOOM */}

          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold tracking-wider text-slate-500">
              ZOOM
            </span>

            <Button
              variant="ghost"
              disabled={zoom <= 1 || !cameraOnline}
              onClick={decreaseZoom}
              className="!p-2"
              title="Zoom out"
            >
              <ZoomOut size={14} />
            </Button>

            <span className="min-w-10 text-center font-mono text-[10px] text-core-cyan">
              {zoom.toFixed(1)}X
            </span>

            <Button
              variant="ghost"
              disabled={zoom >= 4 || !cameraOnline}
              onClick={increaseZoom}
              className="!p-2"
              title="Zoom in"
            >
              <ZoomIn size={14} />
            </Button>
          </div>

          {/* OVERLAY TOGGLES */}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowGrid((value) => !value)}
              className={`flex items-center gap-1.5 text-[9px] font-bold ${
                showGrid ? "text-core-cyan" : "text-slate-500"
              }`}
              aria-pressed={showGrid}
            >
              <Grid2X2 size={13} />
              GRID
            </button>

            <button
              type="button"
              onClick={() => setShowCrosshair((value) => !value)}
              className={`flex items-center gap-1.5 text-[9px] font-bold ${
                showCrosshair ? "text-core-cyan" : "text-slate-500"
              }`}
              aria-pressed={showCrosshair}
            >
              <Crosshair size={13} />
              CROSSHAIR
            </button>
          </div>
        </div>
      </Card>

      {/* ================================== */}
      {/* CAMERA DIAGNOSTICS */}
      {/* ================================== */}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "CAMERA SENSOR",
            value: cameraOnline ? "ONLINE" : "OFFLINE",
          },
          {
            label: "RECORDING",
            value: isRecording ? (isPaused ? "PAUSED" : "ACTIVE") : "STANDBY",
          },
          {
            label: "RECORD TIME",
            value: formatTime(recordingTime),
          },
          {
            label: "SNAPSHOTS",
            value: String(snapshotCount).padStart(2, "0"),
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-core-border bg-core-panel p-3"
          >
            <p className="text-[8px] font-bold tracking-wider text-slate-500">
              {item.label}
            </p>

            <p className="mt-2 text-xs font-bold text-slate-200">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* ================================== */}
      {/* CAMERA NOTICE */}
      {/* ================================== */}

      <div className="flex items-start gap-2 rounded-lg border border-core-amber/20 bg-core-amber/5 p-3">
        <Focus size={14} className="mt-0.5 shrink-0 text-core-amber" />

        <p className="text-[9px] leading-relaxed text-slate-400">
          CAMERA SIMULATION: This interface renders a synthetic scene. It does
          not receive real camera footage or save actual video files. Recording
          and snapshot controls update local UI state only.
        </p>
      </div>
    </section>
  );
}
