/* src/simulation/voice/voice.messages.ts */

import type {
  VoiceAnnouncement,
  VoiceCategory,
  VoicePriority,
} from "./voice.engine";

// ============================================
// ANNOUNCEMENT FACTORY
// ============================================

function createAnnouncement(
  id: string,
  category: VoiceCategory,
  priority: VoicePriority,
  text: string,
): VoiceAnnouncement {
  return {
    id,
    category,
    priority,
    text,
  };
}

// ============================================
// SYSTEM ANNOUNCEMENTS
// ============================================

export const SYSTEM_MESSAGES: VoiceAnnouncement[] = [
  createAnnouncement(
    "system-001",
    "SYSTEM",
    "NORMAL",
    "Phantom Core command center is online. All simulation systems are operational.",
  ),
  createAnnouncement(
    "system-002",
    "SYSTEM",
    "NORMAL",
    "System diagnostics completed. All virtual modules are responding.",
  ),
  createAnnouncement(
    "system-003",
    "SYSTEM",
    "LOW",
    "Command center environment is running in simulation mode.",
  ),
  createAnnouncement(
    "system-004",
    "SYSTEM",
    "NORMAL",
    "System monitoring is active. Waiting for new simulation events.",
  ),
  createAnnouncement(
    "system-005",
    "SYSTEM",
    "LOW",
    "All command center interfaces are available.",
  ),
  createAnnouncement(
    "system-006",
    "SYSTEM",
    "NORMAL",
    "Phantom Core system status is stable.",
  ),
];

// ============================================
// FLIGHT ANNOUNCEMENTS
// ============================================

export const FLIGHT_MESSAGES: VoiceAnnouncement[] = [
  createAnnouncement(
    "flight-001",
    "FLIGHT",
    "NORMAL",
    "Virtual aircraft telemetry monitoring is active.",
  ),
  createAnnouncement(
    "flight-002",
    "FLIGHT",
    "NORMAL",
    "Flight monitoring system is receiving simulated aircraft data.",
  ),
  createAnnouncement(
    "flight-003",
    "FLIGHT",
    "LOW",
    "Virtual fleet status has been refreshed.",
  ),
  createAnnouncement(
    "flight-004",
    "FLIGHT",
    "NORMAL",
    "Aircraft movement simulation is running.",
  ),
  createAnnouncement(
    "flight-005",
    "FLIGHT",
    "LOW",
    "Flight telemetry is being updated continuously.",
  ),
  createAnnouncement(
    "flight-006",
    "FLIGHT",
    "NORMAL",
    "Virtual flight operations are being monitored by the command center.",
  ),
];

// ============================================
// NAVIGATION ANNOUNCEMENTS
// ============================================

export const NAVIGATION_MESSAGES: VoiceAnnouncement[] = [
  createAnnouncement(
    "navigation-001",
    "NAVIGATION",
    "NORMAL",
    "Navigation monitoring is active. Virtual aircraft positions are being tracked.",
  ),
  createAnnouncement(
    "navigation-002",
    "NAVIGATION",
    "LOW",
    "Navigation simulation is operating normally.",
  ),
  createAnnouncement(
    "navigation-003",
    "NAVIGATION",
    "NORMAL",
    "Virtual positioning data is being refreshed.",
  ),
  createAnnouncement(
    "navigation-004",
    "NAVIGATION",
    "LOW",
    "Map tracking interface is ready.",
  ),
  createAnnouncement(
    "navigation-005",
    "NAVIGATION",
    "NORMAL",
    "Navigation data is available for the virtual fleet.",
  ),
];

// ============================================
// BATTERY ANNOUNCEMENTS
// ============================================

export const BATTERY_MESSAGES: VoiceAnnouncement[] = [
  createAnnouncement(
    "battery-001",
    "BATTERY",
    "NORMAL",
    "Battery telemetry monitoring is active across the virtual fleet.",
  ),
  createAnnouncement(
    "battery-002",
    "BATTERY",
    "LOW",
    "Battery health monitoring is running.",
  ),
  createAnnouncement(
    "battery-003",
    "BATTERY",
    "NORMAL",
    "Virtual aircraft power levels are being monitored.",
  ),
  createAnnouncement(
    "battery-004",
    "BATTERY",
    "LOW",
    "Power management system is online.",
  ),
];

// ============================================
// COMMUNICATION ANNOUNCEMENTS
// ============================================

export const COMMUNICATION_MESSAGES: VoiceAnnouncement[] = [
  createAnnouncement(
    "communication-001",
    "COMMUNICATION",
    "NORMAL",
    "Communication link monitoring is active.",
  ),
  createAnnouncement(
    "communication-002",
    "COMMUNICATION",
    "LOW",
    "Virtual aircraft communication status has been updated.",
  ),
  createAnnouncement(
    "communication-003",
    "COMMUNICATION",
    "NORMAL",
    "Signal quality monitoring is running.",
  ),
  createAnnouncement(
    "communication-004",
    "COMMUNICATION",
    "LOW",
    "Communication diagnostics are available.",
  ),
];

// ============================================
// CAMERA ANNOUNCEMENTS
// ============================================

export const CAMERA_MESSAGES: VoiceAnnouncement[] = [
  createAnnouncement(
    "camera-001",
    "CAMERA",
    "NORMAL",
    "Virtual camera monitoring system is ready.",
  ),
  createAnnouncement(
    "camera-002",
    "CAMERA",
    "LOW",
    "Camera interface is available for the selected virtual aircraft.",
  ),
  createAnnouncement(
    "camera-003",
    "CAMERA",
    "NORMAL",
    "Camera connection status is being monitored.",
  ),
  createAnnouncement(
    "camera-004",
    "CAMERA",
    "LOW",
    "Video simulation module is online.",
  ),
];

// ============================================
// WARNING ANNOUNCEMENTS
// ============================================

export const WARNING_MESSAGES: VoiceAnnouncement[] = [
  createAnnouncement(
    "warning-001",
    "WARNING",
    "HIGH",
    "Attention. A virtual aircraft telemetry warning requires review.",
  ),
  createAnnouncement(
    "warning-002",
    "WARNING",
    "HIGH",
    "Warning. Simulated communication quality is below the configured threshold.",
  ),
  createAnnouncement(
    "warning-003",
    "WARNING",
    "HIGH",
    "Attention. A virtual fleet health warning has been detected.",
  ),
  createAnnouncement(
    "warning-004",
    "WARNING",
    "CRITICAL",
    "Critical simulation alert. Review the command center event timeline.",
  ),
];

// ============================================
// MISSION ANNOUNCEMENTS
// ============================================

export const MISSION_MESSAGES: VoiceAnnouncement[] = [
  createAnnouncement(
    "mission-001",
    "MISSION",
    "NORMAL",
    "Mission control is ready. No active mission has been selected.",
  ),
  createAnnouncement(
    "mission-002",
    "MISSION",
    "LOW",
    "Mission planning module is available.",
  ),
  createAnnouncement(
    "mission-003",
    "MISSION",
    "NORMAL",
    "Mission monitoring interface is online.",
  ),
  createAnnouncement(
    "mission-004",
    "MISSION",
    "LOW",
    "Virtual mission configuration is ready.",
  ),
  createAnnouncement(
    "mission-005",
    "MISSION",
    "NORMAL",
    "Mission status monitoring is active.",
  ),
];

// ============================================
// ALL ANNOUNCEMENTS
// ============================================

export const VOICE_ANNOUNCEMENTS: VoiceAnnouncement[] = [
  ...SYSTEM_MESSAGES,
  ...FLIGHT_MESSAGES,
  ...NAVIGATION_MESSAGES,
  ...BATTERY_MESSAGES,
  ...COMMUNICATION_MESSAGES,
  ...CAMERA_MESSAGES,
  ...WARNING_MESSAGES,
  ...MISSION_MESSAGES,
];

// ============================================
// CATEGORY CONFIGURATION
// ============================================

export const VOICE_CATEGORIES: {
  id: VoiceCategory;
  label: string;
  description: string;
}[] = [
  {
    id: "SYSTEM",
    label: "System",
    description: "Command center and system status announcements.",
  },
  {
    id: "FLIGHT",
    label: "Flight",
    description: "Virtual aircraft and flight monitoring announcements.",
  },
  {
    id: "NAVIGATION",
    label: "Navigation",
    description: "Virtual positioning and navigation announcements.",
  },
  {
    id: "BATTERY",
    label: "Battery",
    description: "Battery and power monitoring announcements.",
  },
  {
    id: "COMMUNICATION",
    label: "Communication",
    description: "Communication and signal monitoring announcements.",
  },
  {
    id: "CAMERA",
    label: "Camera",
    description: "Camera and video simulation announcements.",
  },
  {
    id: "WARNING",
    label: "Warnings",
    description: "Simulation warnings and critical alerts.",
  },
  {
    id: "MISSION",
    label: "Mission",
    description: "Mission planning and monitoring announcements.",
  },
];

// ============================================
// ANNOUNCEMENT HELPERS
// ============================================

export function getAnnouncementsByCategory(
  category: VoiceCategory,
): VoiceAnnouncement[] {
  return VOICE_ANNOUNCEMENTS.filter(
    (announcement) => announcement.category === category,
  );
}

export function getAnnouncementsByPriority(
  priority: VoicePriority,
): VoiceAnnouncement[] {
  return VOICE_ANNOUNCEMENTS.filter(
    (announcement) => announcement.priority === priority,
  );
}

export function getRandomAnnouncement(
  categories?: VoiceCategory[],
  excludeId?: string,
): VoiceAnnouncement | null {
  let available = VOICE_ANNOUNCEMENTS;

  if (categories?.length) {
    available = available.filter((announcement) =>
      categories.includes(announcement.category),
    );
  }

  if (excludeId && available.length > 1) {
    available = available.filter(
      (announcement) => announcement.id !== excludeId,
    );
  }

  if (!available.length) {
    return null;
  }

  const index = Math.floor(Math.random() * available.length);

  return available[index];
}

export function getAnnouncementById(id: string): VoiceAnnouncement | undefined {
  return VOICE_ANNOUNCEMENTS.find((announcement) => announcement.id === id);
}

// ============================================
// DYNAMIC ANNOUNCEMENT GENERATORS
// ============================================

export const createDynamicAnnouncement = {
  droneStatus(droneName: string, status: string): VoiceAnnouncement {
    return createAnnouncement(
      `dynamic-drone-${Date.now()}`,
      "FLIGHT",
      "NORMAL",
      `${droneName} status updated. Current status: ${status}.`,
    );
  },

  batteryWarning(droneName: string, battery: number): VoiceAnnouncement {
    return createAnnouncement(
      `dynamic-battery-${Date.now()}`,
      "WARNING",
      battery <= 15 ? "CRITICAL" : "HIGH",
      `Warning. ${droneName} battery level is ${Math.round(battery)} percent.`,
    );
  },

  signalWarning(droneName: string, signal: number): VoiceAnnouncement {
    return createAnnouncement(
      `dynamic-signal-${Date.now()}`,
      "WARNING",
      signal <= 20 ? "CRITICAL" : "HIGH",
      `Communication warning. ${droneName} simulated signal strength is ${Math.round(
        signal,
      )} percent.`,
    );
  },

  altitudeUpdate(droneName: string, altitude: number): VoiceAnnouncement {
    return createAnnouncement(
      `dynamic-altitude-${Date.now()}`,
      "FLIGHT",
      "NORMAL",
      `${droneName} current simulated altitude is ${Math.round(
        altitude,
      )} meters.`,
    );
  },

  speedUpdate(droneName: string, speed: number): VoiceAnnouncement {
    return createAnnouncement(
      `dynamic-speed-${Date.now()}`,
      "FLIGHT",
      "NORMAL",
      `${droneName} current simulated speed is ${speed.toFixed(
        1,
      )} meters per second.`,
    );
  },

  cameraStatus(droneName: string, connected: boolean): VoiceAnnouncement {
    return createAnnouncement(
      `dynamic-camera-${Date.now()}`,
      "CAMERA",
      "NORMAL",
      connected
        ? `${droneName} virtual camera connection is active.`
        : `${droneName} virtual camera connection is unavailable.`,
    );
  },

  missionStatus(missionName: string, status: string): VoiceAnnouncement {
    return createAnnouncement(
      `dynamic-mission-${Date.now()}`,
      "MISSION",
      "NORMAL",
      `Mission ${missionName} status updated. ${status}.`,
    );
  },

  systemWarning(message: string): VoiceAnnouncement {
    return createAnnouncement(
      `dynamic-warning-${Date.now()}`,
      "WARNING",
      "HIGH",
      `System warning. ${message}`,
    );
  },
};

// ============================================
// ANNOUNCEMENT STATISTICS
// ============================================

export function getVoiceMessageStats() {
  const categoryCounts = VOICE_CATEGORIES.map((category) => ({
    category: category.id,
    label: category.label,
    count: getAnnouncementsByCategory(category.id).length,
  }));

  return {
    total: VOICE_ANNOUNCEMENTS.length,
    categories: VOICE_CATEGORIES.length,
    categoryCounts,
    highPriority: getAnnouncementsByPriority("HIGH").length,
    criticalPriority: getAnnouncementsByPriority("CRITICAL").length,
  };
}
