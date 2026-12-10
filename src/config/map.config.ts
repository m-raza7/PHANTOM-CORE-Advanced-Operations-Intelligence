/* =========================================================
   PHANTOM CORE — MAP CONFIGURATION

   Centralized configuration for the PHANTOM CORE
   interactive operations map.

   Map engine: MapLibre GL
   Coordinate format: [longitude, latitude]
========================================================= */

/**
 * MAP PROVIDER
 */
export const MAP_PROVIDER = {
  name: "MAPTILER",

  styleUrl: import.meta.env.VITE_MAPTILER_STYLE_URL || "",

  attribution:
    '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
} as const;

/**
 * CITY LOCATION TYPE
 */
export interface CityLocation {
  id: string;
  name: string;
  state: string;
  country: string;
  coordinates: [number, number];
  zoom: number;
}

/**
 * AVAILABLE OPERATING CITIES
 *
 * All coordinates use [longitude, latitude].
 */
export const CITY_LOCATIONS: CityLocation[] = [
  {
    id: "pune",
    name: "Pune",
    state: "Maharashtra",
    country: "India",
    coordinates: [73.8567, 18.5204],
    zoom: 12,
  },
  {
    id: "mumbai",
    name: "Mumbai",
    state: "Maharashtra",
    country: "India",
    coordinates: [72.8777, 19.076],
    zoom: 12,
  },
  {
    id: "delhi",
    name: "New Delhi",
    state: "Delhi",
    country: "India",
    coordinates: [77.209, 28.6139],
    zoom: 12,
  },
  {
    id: "bangalore",
    name: "Bengaluru",
    state: "Karnataka",
    country: "India",
    coordinates: [77.5946, 12.9716],
    zoom: 12,
  },
  {
    id: "hyderabad",
    name: "Hyderabad",
    state: "Telangana",
    country: "India",
    coordinates: [78.4867, 17.385],
    zoom: 12,
  },
  {
    id: "chennai",
    name: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    coordinates: [80.2707, 13.0827],
    zoom: 12,
  },
  {
    id: "kolkata",
    name: "Kolkata",
    state: "West Bengal",
    country: "India",
    coordinates: [88.3639, 22.5726],
    zoom: 12,
  },
  {
    id: "jaipur",
    name: "Jaipur",
    state: "Rajasthan",
    country: "India",
    coordinates: [75.7873, 26.9124],
    zoom: 12,
  },
  {
    id: "ahmedabad",
    name: "Ahmedabad",
    state: "Gujarat",
    country: "India",
    coordinates: [72.5714, 23.0225],
    zoom: 12,
  },
  {
    id: "goa",
    name: "Panaji",
    state: "Goa",
    country: "India",
    coordinates: [73.8278, 15.4909],
    zoom: 12,
  },
  {
    id: "lucknow",
    name: "Lucknow",
    state: "Uttar Pradesh",
    country: "India",
    coordinates: [80.9462, 26.8467],
    zoom: 12,
  },
  {
    id: "chandigarh",
    name: "Chandigarh",
    state: "Chandigarh",
    country: "India",
    coordinates: [76.7794, 30.7333],
    zoom: 12,
  },
  {
    id: "indore",
    name: "Indore",
    state: "Madhya Pradesh",
    country: "India",
    coordinates: [75.8577, 22.7196],
    zoom: 12,
  },
  {
    id: "kochi",
    name: "Kochi",
    state: "Kerala",
    country: "India",
    coordinates: [76.2673, 9.9312],
    zoom: 12,
  },
  {
    id: "nagpur",
    name: "Nagpur",
    state: "Maharashtra",
    country: "India",
    coordinates: [79.0882, 21.1458],
    zoom: 12,
  },
];

/**
 * DEFAULT OPERATING CITY
 */
export const DEFAULT_CITY_ID = "pune";

/**
 * GET CITY BY ID
 */
export function getCityById(cityId: string): CityLocation | undefined {
  return CITY_LOCATIONS.find((city) => city.id === cityId);
}

/**
 * GET DEFAULT CITY
 */
export function getDefaultCity(): CityLocation {
  return getCityById(DEFAULT_CITY_ID) ?? CITY_LOCATIONS[0];
}

/**
 * DEFAULT MAP VIEW
 */
export const MAP_CONFIG = {
  center: getDefaultCity().coordinates,

  zoom: getDefaultCity().zoom,

  minZoom: 3,

  maxZoom: 20,

  pitch: 0,

  bearing: 0,

  maxBounds: undefined,

  renderWorldCopies: false,

  attributionControl: true,

  navigationControl: true,

  scaleControl: true,

  fullscreenControl: true,

  cooperativeGestures: false,

  preserveDrawingBuffer: true,
} as const;

/**
 * MAP CAMERA SETTINGS
 */
export const MAP_CAMERA_CONFIG = {
  default: {
    zoom: 11,
    pitch: 0,
    bearing: 0,
  },

  overview: {
    zoom: 9,
    pitch: 0,
    bearing: 0,
  },

  tracking: {
    zoom: 15,
    pitch: 50,
    bearing: 0,
  },

  closeUp: {
    zoom: 18,
    pitch: 60,
    bearing: 0,
  },

  cinematic: {
    zoom: 13,
    pitch: 65,
    bearing: 0,
  },
} as const;

/**
 * MAP STYLE PRESETS
 */
export const MAP_STYLES = {
  dark: "dataviz-dark",
  satellite: "satellite",
  streets: "streets-v2",
  outdoor: "outdoor",
  terrain: "topo-v2",
} as const;

export type MapStyleType = keyof typeof MAP_STYLES;

/**
 * DEFAULT MAP STYLE
 */
export const DEFAULT_MAP_STYLE: MapStyleType = "dark";

/**
 * DRONE MAP DISPLAY CONFIGURATION
 */
export const DRONE_MAP_CONFIG = {
  markerSize: 32,

  selectedMarkerSize: 42,

  showDroneLabels: true,

  showFlightTrails: true,

  showHeadingIndicator: true,

  showAltitude: true,

  showSpeed: true,

  trailLength: 120,

  trailWidth: 2,

  trailOpacity: 0.8,

  animationDuration: 500,

  autoFollowSelectedDrone: false,

  followZoom: 15,

  selectedDroneColor: "#00d9f5",

  airborneColor: "#18e6a0",

  standbyColor: "#94a3b8",

  returningColor: "#ffb547",

  emergencyColor: "#ff4655",
} as const;

/**
 * MAP OVERLAYS
 */
export const MAP_OVERLAYS = {
  drones: true,
  flightTrails: true,
  waypoints: true,
  geofences: true,
  telemetry: true,
  grid: false,
  coordinates: false,
  terrain: false,
  weather: false,
  airspace: false,
} as const;

/**
 * SIMULATION AREA
 */
export const SIMULATION_AREA = {
  name: "PUNE OPERATIONS ZONE",

  center: getDefaultCity().coordinates,

  radius: 10000,

  color: "#00d9f5",

  fillColor: "#00d9f5",

  fillOpacity: 0.05,

  lineWidth: 2,

  lineOpacity: 0.7,
} as const;

/**
 * MAP INTERACTION SETTINGS
 */
export const MAP_INTERACTION_CONFIG = {
  dragPan: true,
  scrollZoom: true,
  doubleClickZoom: true,
  touchZoomRotate: true,
  keyboard: true,
  boxZoom: true,
  dragRotate: true,
  pitchWithRotate: true,
  clickTolerance: 3,
} as const;

/**
 * MAP UPDATE SETTINGS
 */
export const MAP_UPDATE_CONFIG = {
  telemetryRefreshInterval: 1000,
  markerAnimationInterval: 100,
  trailUpdateInterval: 500,
  cameraTransitionDuration: 800,
  resizeDebounce: 150,
} as const;

/**
 * MAP COLORS
 */
export const MAP_COLORS = {
  background: "#06121b",
  panel: "#0b1c28",
  border: "#1c3a4a",
  cyan: "#00d9f5",
  green: "#18e6a0",
  amber: "#ffb547",
  red: "#ff4655",
  purple: "#a879ff",
  white: "#ffffff",
  muted: "#64748b",
} as const;

/**
 * MAP FEATURE FLAGS
 */
export const MAP_FEATURES = {
  enableDroneTracking: true,
  enableFlightTrails: true,
  enableMapRotation: true,
  enable3DView: true,
  enableSatelliteView: true,
  enableTerrainView: true,
  enableFullscreen: true,
  enableCoordinateDisplay: true,
  enableDistanceMeasurement: true,
  enableWaypointSelection: true,
  enableGeofenceVisualization: true,
  enableCameraMarkers: true,
  enablePlaybackMode: true,
  enableCitySelection: true,
} as const;

/**
 * INITIAL DRONE MAP LOCATION
 */
export const DEFAULT_DRONE_LOCATION = {
  longitude: 73.8567,
  latitude: 18.5204,
  altitude: 0,
  heading: 0,
} as const;

/**
 * MAP CONFIGURATION HELPERS
 */

/**
 * Convert longitude and latitude into a MapLibre coordinate.
 */
export function toMapCoordinates(
  longitude: number,
  latitude: number,
): [number, number] {
  return [longitude, latitude];
}

/**
 * Check whether coordinates are valid.
 */
export function isValidMapCoordinates(coordinates: [number, number]): boolean {
  const [longitude, latitude] = coordinates;

  return (
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    latitude >= -85.051129 &&
    latitude <= 85.051129
  );
}

/**
 * Get a map camera preset.
 */
export function getMapCameraPreset(preset: keyof typeof MAP_CAMERA_CONFIG) {
  return MAP_CAMERA_CONFIG[preset];
}

/**
 * Get the default map center.
 */
export function getDefaultMapCenter(): [number, number] {
  return [...MAP_CONFIG.center];
}

/**
 * Get the default map style identifier.
 */
export function getDefaultMapStyle(): string {
  return MAP_STYLES[DEFAULT_MAP_STYLE];
}
