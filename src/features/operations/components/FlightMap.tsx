import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  ScaleControl,
  FullscreenControl,
  type StyleSpecification,
  type ErrorEvent,
} from "maplibre-gl";

import {
  Activity,
  Battery,
  Crosshair,
  Layers,
  MapPin,
  Navigation,
  Radio,
  RotateCcw,
} from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";

import {
  useDroneStore,
  droneActions,
  type Drone,
  type DroneStatus,
} from "../../../store/drone.store";

import {
  CITY_LOCATIONS,
  DEFAULT_CITY_ID,
  getCityById,
} from "../../../config/map.config";

import CitySelector from "./CitySelector";

import FloatingMapWidget from "./FloatingMapWidget";

// ============================================
// CONFIGURATION
// ============================================

const DEFAULT_CITY = getCityById(DEFAULT_CITY_ID) ?? CITY_LOCATIONS[0];

const MAP_CENTER: [number, number] = DEFAULT_CITY.coordinates;

const DEFAULT_ZOOM = DEFAULT_CITY.zoom;
const SELECTED_ZOOM = 14;

type MapLayer = "DEFAULT" | "SATELLITE" | "TERRAIN";

const MAP_LAYERS: { id: MapLayer; label: string }[] = [
  { id: "DEFAULT", label: "DEFAULT" },
  { id: "SATELLITE", label: "SATELLITE" },
  { id: "TERRAIN", label: "TERRAIN" },
];

const STATUS_COLORS: Record<DroneStatus, string> = {
  "IN FLIGHT": "#18e6a0",
  STANDBY: "#94a3b8",
  RETURNING: "#ffb547",
  HOLDING: "#a879ff",
  "EMERGENCY STOP": "#ff4655",
};

// ============================================
// MAP STYLES
// ============================================

function createMapStyle(layer: MapLayer): StyleSpecification {
  const configurations: Record<
    MapLayer,
    {
      tiles: string[];
      attribution: string;
      paint: {
        "raster-opacity": number;
        "raster-saturation": number;
        "raster-contrast": number;
      };
    }
  > = {
    DEFAULT: {
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      attribution: "© OpenStreetMap contributors",
      paint: {
        "raster-opacity": 0.9,
        "raster-saturation": -0.65,
        "raster-contrast": 0.12,
      },
    },

    SATELLITE: {
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      attribution:
        "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
      paint: {
        "raster-opacity": 1,
        "raster-saturation": 0,
        "raster-contrast": 0,
      },
    },

    TERRAIN: {
      tiles: ["https://a.tile.opentopomap.org/{z}/{x}/{y}.png"],
      attribution:
        "Map data: © OpenStreetMap contributors, SRTM | Map style: © OpenTopoMap",
      paint: {
        "raster-opacity": 1,
        "raster-saturation": 0,
        "raster-contrast": 0,
      },
    },
  };

  const configuration = configurations[layer];

  return {
    version: 8,
    sources: {
      "base-map": {
        type: "raster",
        tiles: configuration.tiles,
        tileSize: 256,
        attribution: configuration.attribution,
      },
    },
    layers: [
      {
        id: "base-map-layer",
        type: "raster",
        source: "base-map",
        paint: configuration.paint,
      },
    ],
  };
}

// ============================================
// HELPERS
// ============================================

function getStatusVariant(
  status: DroneStatus,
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

function getStatusColor(status: DroneStatus): string {
  return STATUS_COLORS[status];
}

function formatCoordinate(value: number): string {
  return value.toFixed(5);
}

// ============================================
// DRONE MARKER
// ============================================

function createDroneMarker(
  drone: Drone,
  onSelect: (droneId: string) => void,
): HTMLButtonElement {
  const marker = document.createElement("button");

  marker.type = "button";
  marker.className = "phantom-drone-marker";
  marker.title = `Select ${drone.name}`;
  marker.setAttribute("aria-label", `Select ${drone.name}`);

  const color = getStatusColor(drone.status);

  const pulse = document.createElement("span");
  pulse.className = "phantom-marker-pulse";
  pulse.style.setProperty("--marker-color", color);

  const core = document.createElement("span");
  core.className = "phantom-marker-core";
  core.style.setProperty("--marker-color", color);
  core.style.transform = `rotate(${drone.heading}deg)`;

  const direction = document.createElement("span");
  direction.className = "phantom-marker-direction";
  direction.textContent = "▲";

  core.appendChild(direction);

  const label = document.createElement("span");
  label.className = "phantom-marker-label";
  label.textContent = drone.id;

  marker.append(pulse, core, label);

  marker.addEventListener("click", (event) => {
    event.stopPropagation();
    onSelect(drone.id);
  });

  return marker;
}

// ============================================
// UPDATE MARKER
// ============================================

function updateDroneMarker(
  marker: Marker,
  drone: Drone,
  selected: boolean,
): void {
  marker.setLngLat(drone.coordinates);

  const element = marker.getElement();
  const color = getStatusColor(drone.status);

  const core = element.querySelector<HTMLElement>(".phantom-marker-core");

  const pulse = element.querySelector<HTMLElement>(".phantom-marker-pulse");

  const label = element.querySelector<HTMLElement>(".phantom-marker-label");

  if (core) {
    core.style.setProperty("--marker-color", color);
    core.style.transform = `rotate(${drone.heading}deg)`;
  }

  if (pulse) {
    pulse.style.setProperty("--marker-color", color);
  }

  if (label) {
    label.textContent = drone.id;
  }

  element.title = `${drone.name} · ${drone.status}`;
  element.setAttribute("aria-label", `Select ${drone.name}`);
  element.classList.toggle("is-selected", selected);
}

// ============================================
// TELEMETRY VALUE
// ============================================

function TelemetryValue({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="text-core-cyan">{icon}</div>

      <div>
        <p className="text-[8px] font-bold tracking-wider text-slate-500">
          {label}
        </p>

        <p className="mt-1 text-xs font-bold tabular-nums text-slate-100">
          {value}
        </p>
      </div>
    </div>
  );
}

// ============================================
// FLIGHT MAP COMPONENT
// ============================================

export default function FlightMap() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  const mapRef = useRef<MapLibreMap | null>(null);

  const markersRef = useRef<Map<string, Marker>>(new Map());

  const dronesRef = useRef<Drone[]>([]);

  const [mapInstance, setMapInstance] = useState<MapLibreMap | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [tileWarning, setTileWarning] = useState(false);

  const [activeLayer, setActiveLayer] = useState<MapLayer>("DEFAULT");

  // ==========================================
  // SHARED DRONE STORE
  // ==========================================

  const { drones, selectedDroneId, simulationRunning } = useDroneStore();

  const selectedDrone =
    drones.find((drone) => drone.id === selectedDroneId) ?? null;

  const activeCount = drones.filter(
    (drone) => drone.status === "IN FLIGHT",
  ).length;

  const returningCount = drones.filter(
    (drone) => drone.status === "RETURNING",
  ).length;

  const holdingCount = drones.filter(
    (drone) => drone.status === "HOLDING",
  ).length;

  // ==========================================
  // KEEP LATEST DRONE DATA
  // ==========================================

  useEffect(() => {
    dronesRef.current = drones;
  }, [drones]);

  // ==========================================
  // SELECT DRONE
  // ==========================================

  const handleSelectDrone = useCallback((droneId: string) => {
    const drone = droneActions.getDrone(droneId);

    if (!drone) return;

    droneActions.selectDrone(droneId);

    mapRef.current?.flyTo({
      center: drone.coordinates,
      zoom: SELECTED_ZOOM,
      duration: 900,
      essential: true,
    });
  }, []);

  // ==========================================
  // INITIALIZE MAP
  // ==========================================

  useEffect(() => {
    const container = mapContainerRef.current;

    if (!container || mapRef.current) return;

    const mapWrapper = container.parentElement;

    let disposed = false;

    const map = new MapLibreMap({
      container,
      style: createMapStyle("DEFAULT"),
      center: MAP_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 4,
      maxZoom: 18,
      attributionControl: {
        compact: true,
      },
    });

    mapRef.current = map;

    // Navigation controls
    map.addControl(
      new NavigationControl({
        showCompass: true,
        showZoom: true,
        visualizePitch: true,
      }),
      "top-right",
    );

    // Fullscreen control
    map.addControl(
      new FullscreenControl({
        container: mapWrapper ?? undefined,
      }),
      "top-right",
    );

    // Distance scale
    map.addControl(
      new ScaleControl({
        maxWidth: 100,
        unit: "metric",
      }),
      "bottom-left",
    );

    // ========================================
    // MAP LOAD
    // ========================================

    const handleLoad = () => {
      if (disposed) return;

      setMapReady(true);
      setMapError(false);
      setMapInstance(map);

      dronesRef.current.forEach((drone) => {
        if (markersRef.current.has(drone.id)) return;

        const element = createDroneMarker(drone, handleSelectDrone);

        const marker = new Marker({
          element,
          anchor: "center",
        })
          .setLngLat(drone.coordinates)
          .addTo(map);

        markersRef.current.set(drone.id, marker);
      });
    };

    map.on("load", handleLoad);

    // ========================================
    // MAP RESOURCE ERRORS
    // ========================================

    const handleMapError = (event: ErrorEvent) => {
      if (disposed) return;

      console.warn(
        "PHANTOM CORE map resource warning:",
        event.error?.message ?? "Unknown map error",
      );

      if (!map.isStyleLoaded()) {
        setMapError(true);
      } else {
        setTileWarning(true);
      }
    };
    map.on("error", handleMapError);

    // ========================================
    // FULLSCREEN RESIZE
    // ========================================

    const handleFullscreenChange = () => {
      requestAnimationFrame(() => {
        if (!disposed) {
          map.resize();
        }
      });
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    // ========================================
    // RESPONSIVE MAP
    // ========================================

    const resizeObserver = new ResizeObserver(() => {
      if (!disposed) {
        map.resize();
      }
    });

    resizeObserver.observe(container);

    if (mapWrapper) {
      resizeObserver.observe(mapWrapper);
    }

    // ========================================
    // CLEANUP
    // ========================================

    return () => {
      disposed = true;

      resizeObserver.disconnect();

      document.removeEventListener("fullscreenchange", handleFullscreenChange);

      map.off("load", handleLoad);
      map.off("error", handleMapError);

      markersRef.current.forEach((marker) => {
        marker.remove();
      });

      markersRef.current.clear();

      map.remove();

      mapRef.current = null;

      setMapInstance(null);
      setMapReady(false);
    };
  }, [handleSelectDrone]);

  // ==========================================
  // SYNCHRONIZE LIVE DRONE MARKERS
  // ==========================================

  useEffect(() => {
    const map = mapRef.current;

    if (!map || !mapReady) return;

    const currentDroneIds = new Set(drones.map((drone) => drone.id));

    // Remove deleted drones
    markersRef.current.forEach((marker, droneId) => {
      if (!currentDroneIds.has(droneId)) {
        marker.remove();
        markersRef.current.delete(droneId);
      }
    });

    // Create or update markers
    drones.forEach((drone) => {
      const selected = drone.id === selectedDroneId;

      const existingMarker = markersRef.current.get(drone.id);

      if (existingMarker) {
        updateDroneMarker(existingMarker, drone, selected);
        return;
      }

      const element = createDroneMarker(drone, handleSelectDrone);

      element.classList.toggle("is-selected", selected);

      const marker = new Marker({
        element,
        anchor: "center",
      })
        .setLngLat(drone.coordinates)
        .addTo(map);

      markersRef.current.set(drone.id, marker);
    });
  }, [drones, mapReady, selectedDroneId, handleSelectDrone]);

  // ==========================================
  // CHANGE MAP LAYER
  // ==========================================

  const handleLayerChange = useCallback(
    (layer: MapLayer) => {
      if (layer === activeLayer) return;

      const map = mapRef.current;

      if (!map || !mapReady) return;

      setActiveLayer(layer);
      setTileWarning(false);
      setMapError(false);

      map.setStyle(createMapStyle(layer));
    },
    [activeLayer, mapReady],
  );

  // ==========================================
  // RESET MAP VIEW
  // ==========================================

  const handleResetView = useCallback(() => {
    mapRef.current?.flyTo({
      center: MAP_CENTER,
      zoom: DEFAULT_ZOOM,
      pitch: 0,
      bearing: 0,
      duration: 1200,
      essential: true,
    });

    if (drones.length > 0) {
      droneActions.selectDrone(drones[0].id);
    }
  }, [drones]);

  // ==========================================
  // FOCUS SELECTED DRONE
  // ==========================================

  const handleFocusSelected = useCallback(() => {
    if (!selectedDrone || !mapRef.current) return;

    mapRef.current.flyTo({
      center: selectedDrone.coordinates,
      zoom: SELECTED_ZOOM,
      duration: 900,
      essential: true,
    });
  }, [selectedDrone]);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="overflow-hidden rounded-xl border border-core-border bg-core-panel">
      {/* MAP HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-core-border px-4 py-4">
        <div>
          <div className="flex items-center gap-2">
            <MapPin size={15} className="text-core-cyan" />

            <h2 className="text-xs font-bold tracking-[0.16em] text-slate-100">
              LIVE FLIGHT MAP
            </h2>

            <Badge variant="info">SIMULATION</Badge>
          </div>

          <p className="mt-1 text-[10px] text-slate-500">
            Shared virtual fleet positions and operational overview
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <span
              className={`h-2 w-2 rounded-full ${
                mapReady ? "animate-pulse bg-core-green" : "bg-core-amber"
              }`}
            />

            <span
              className={`text-[9px] font-bold tracking-wider ${
                mapReady ? "text-core-green" : "text-core-amber"
              }`}
            >
              {mapReady ? "MAP ONLINE" : "CONNECTING"}
            </span>
          </div>

          <Button
            onClick={handleFocusSelected}
            disabled={!selectedDrone || !mapReady}
            className="!px-3 !py-2"
            title="Focus selected drone"
          >
            <Crosshair size={13} />
            <span className="text-[9px]">FOCUS UNIT</span>
          </Button>

          <Button
            onClick={handleResetView}
            disabled={!mapReady}
            className="!px-3 !py-2"
            title="Reset map view"
          >
            <RotateCcw size={13} />
            <span className="text-[9px]">RESET VIEW</span>
          </Button>
        </div>
      </div>

      {/* MAP CONTAINER */}
      <div className="phantom-map-wrapper relative isolate h-full w-full overflow-hidden">
        <div
          ref={mapContainerRef}
          className="phantom-map-canvas h-[360px] w-full bg-[#071722] sm:h-[460px] lg:h-[520px]"
        />

        {/* FLOATING CITY SELECTOR */}
        <FloatingMapWidget initialWidth={280}>
          <CitySelector map={mapInstance} />
        </FloatingMapWidget>
        {/* MAP LAYER SELECTOR */}

        <div className="absolute left-1/2 top-3 z-10 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-core-border bg-[#071722]/95 p-1 shadow-xl backdrop-blur-md">
          <div className="flex items-center px-2 text-core-cyan">
            <Layers size={13} />
          </div>

          {MAP_LAYERS.map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => handleLayerChange(layer.id)}
              disabled={!mapReady}
              aria-pressed={activeLayer === layer.id}
              className={`rounded-md px-2.5 py-2 text-[8px] font-bold tracking-wider transition-colors sm:px-3 sm:text-[9px] ${
                activeLayer === layer.id
                  ? "bg-core-cyan/15 text-core-cyan"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {layer.label}
            </button>
          ))}
        </div>

        {/* LOADING */}

        {!mapReady && !mapError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#071722]">
            <div className="text-center">
              <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-core-cyan/20 border-t-core-cyan" />

              <p className="text-[10px] font-bold tracking-widest text-core-cyan">
                INITIALIZING FLIGHT MAP
              </p>

              <p className="mt-1 text-[9px] text-slate-500">
                Loading map tiles...
              </p>
            </div>
          </div>
        )}

        {/* MAP ERROR */}

        {mapError && (
          <div className="absolute left-3 top-3 z-30 rounded-lg border border-core-amber/30 bg-core-panel/95 px-3 py-2">
            <p className="text-[9px] text-core-amber">
              Map could not initialize. Check your connection and reload.
            </p>
          </div>
        )}

        {/* TILE WARNING */}

        {tileWarning && !mapError && (
          <div className="absolute left-3 top-3 z-30 rounded-lg border border-core-amber/30 bg-core-panel/95 px-3 py-2">
            <p className="text-[9px] text-core-amber">
              Some map tiles may be unavailable.
            </p>
          </div>
        )}

        {/* FLEET TRACKING OVERLAY */}

        <div className="absolute left-3 top-3 z-[5] rounded-lg border border-core-border bg-[#071722]/90 p-3 backdrop-blur-md">
          <p className="text-[8px] font-bold tracking-[0.18em] text-slate-500">
            FLEET TRACKING
          </p>

          <div className="mt-2 flex items-center gap-2">
            <Crosshair size={14} className="text-core-cyan" />

            <span className="text-lg font-bold tabular-nums text-slate-100">
              {drones.length.toString().padStart(2, "0")}
            </span>

            <span className="text-[9px] text-slate-400">UNITS</span>
          </div>

          <div className="mt-2 space-y-1">
            <p className="text-[9px] text-core-green">
              {activeCount} currently in flight
            </p>

            <p className="text-[9px] text-core-amber">
              {returningCount} returning to base
            </p>

            <p className="text-[9px] text-purple-400">
              {holdingCount} holding position
            </p>
          </div>

          <div className="mt-2 border-t border-core-border pt-2">
            <p
              className={`text-[8px] font-bold tracking-wider ${
                simulationRunning ? "text-core-green" : "text-core-amber"
              }`}
            >
              {simulationRunning ? "SIMULATION RUNNING" : "SIMULATION PAUSED"}
            </p>
          </div>
        </div>

        {/* MAP LEGEND */}

        <div className="absolute bottom-8 right-3 z-[5] rounded-lg border border-core-border bg-[#071722]/90 p-3 backdrop-blur-md">
          <p className="mb-2 text-[8px] font-bold tracking-widest text-slate-500">
            UNIT STATUS
          </p>

          {(
            [
              ["IN FLIGHT", STATUS_COLORS["IN FLIGHT"]],
              ["RETURNING", STATUS_COLORS.RETURNING],
              ["STANDBY", STATUS_COLORS.STANDBY],
              ["HOLDING", STATUS_COLORS.HOLDING],
              ["EMERGENCY STOP", STATUS_COLORS["EMERGENCY STOP"]],
            ] as const
          ).map(([label, color]) => (
            <div
              key={label}
              className="mb-1.5 flex items-center gap-2 last:mb-0"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: color }}
              />

              <span className="text-[9px] text-slate-300">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* SELECTED DRONE TELEMETRY */}

      <div className="border-t border-core-border bg-[#081923] p-4">
        {selectedDrone ? (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_repeat(4,minmax(0,1fr))]">
              {/* SELECTED UNIT */}

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-core-cyan/20 bg-core-cyan/5 text-core-cyan">
                  <Navigation size={18} />
                </div>

                <div className="min-w-0">
                  <p className="text-[9px] text-slate-500">
                    SELECTED VIRTUAL UNIT
                  </p>

                  <p className="mt-1 truncate text-xs font-bold text-slate-100">
                    {selectedDrone.name}
                  </p>

                  <Badge variant={getStatusVariant(selectedDrone.status)}>
                    {selectedDrone.status}
                  </Badge>
                </div>
              </div>

              <TelemetryValue
                icon={<Battery size={14} />}
                label="BATTERY"
                value={`${selectedDrone.battery.toFixed(1)}%`}
              />

              <TelemetryValue
                icon={<Activity size={14} />}
                label="ALTITUDE"
                value={`${selectedDrone.altitude.toFixed(1)} m`}
              />

              <TelemetryValue
                icon={<Navigation size={14} />}
                label="SPEED"
                value={`${selectedDrone.speed.toFixed(1)} m/s`}
              />

              <TelemetryValue
                icon={<Radio size={14} />}
                label="SIGNAL"
                value={`${selectedDrone.signal.toFixed(0)}%`}
              />
            </div>

            {/* COORDINATES */}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-core-border/70 pt-3">
              <p className="text-[9px] text-slate-500">
                Shared simulation coordinates · {selectedDrone.id}
              </p>

              <p className="font-mono text-[9px] text-core-cyan">
                {formatCoordinate(selectedDrone.coordinates[1])}° N /{" "}
                {formatCoordinate(selectedDrone.coordinates[0])}° E
              </p>
            </div>

            {/* HEADING */}

            <div className="mt-2 flex items-center justify-between">
              <span className="text-[9px] text-slate-500">CURRENT HEADING</span>

              <span className="font-mono text-[10px] font-bold text-core-cyan">
                {selectedDrone.heading.toFixed(0)}°
              </span>
            </div>
          </>
        ) : (
          <p className="text-center text-[10px] text-slate-500">
            Select a virtual drone marker to view its telemetry.
          </p>
        )}
      </div>
    </section>
  );
}
