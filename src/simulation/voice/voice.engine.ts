/* src/simulation/voice/voice.engine.ts */

// ============================================
// TYPES
// ============================================

export type VoiceCategory =
  | "SYSTEM"
  | "FLIGHT"
  | "NAVIGATION"
  | "BATTERY"
  | "COMMUNICATION"
  | "CAMERA"
  | "WARNING"
  | "MISSION";

export type VoicePriority = "LOW" | "NORMAL" | "HIGH" | "CRITICAL";

export interface VoiceAnnouncement {
  id: string;
  category: VoiceCategory;
  priority: VoicePriority;
  text: string;
}

export interface VoiceSettings {
  enabled: boolean;
  volume: number;
  rate: number;
  pitch: number;
  interval: number;
  voiceURI: string;
  enabledCategories: VoiceCategory[];
  repeatAnnouncements: boolean;
}

export type VoiceEngineStatus = "IDLE" | "SPEAKING" | "PAUSED" | "STOPPED";

export interface VoiceEngineState {
  status: VoiceEngineStatus;
  isEnabled: boolean;
  currentMessage: VoiceAnnouncement | null;
  lastMessage: VoiceAnnouncement | null;
  history: VoiceAnnouncement[];
  availableVoices: SpeechSynthesisVoice[];
  settings: VoiceSettings;
  error: string | null;
}

// ============================================
// DEFAULT ANNOUNCEMENTS
// ============================================

const ANNOUNCEMENTS: VoiceAnnouncement[] = [
  {
    id: "system-001",
    category: "SYSTEM",
    priority: "NORMAL",
    text: "Phantom Core command center is operational. All simulation systems are running.",
  },
  {
    id: "system-002",
    category: "SYSTEM",
    priority: "NORMAL",
    text: "System status check completed. Simulation environment is active.",
  },
  {
    id: "system-003",
    category: "SYSTEM",
    priority: "LOW",
    text: "All command center modules are available.",
  },
  {
    id: "flight-001",
    category: "FLIGHT",
    priority: "NORMAL",
    text: "Virtual aircraft telemetry is being monitored.",
  },
  {
    id: "flight-002",
    category: "FLIGHT",
    priority: "NORMAL",
    text: "Flight monitoring system is receiving simulated telemetry.",
  },
  {
    id: "flight-003",
    category: "FLIGHT",
    priority: "LOW",
    text: "Virtual fleet status has been refreshed.",
  },
  {
    id: "navigation-001",
    category: "NAVIGATION",
    priority: "NORMAL",
    text: "Navigation monitoring is active. Virtual aircraft positions are being tracked.",
  },
  {
    id: "navigation-002",
    category: "NAVIGATION",
    priority: "LOW",
    text: "Navigation systems are operating in simulation mode.",
  },
  {
    id: "battery-001",
    category: "BATTERY",
    priority: "NORMAL",
    text: "Battery telemetry monitoring is active across the virtual fleet.",
  },
  {
    id: "communication-001",
    category: "COMMUNICATION",
    priority: "NORMAL",
    text: "Communication link monitoring is active.",
  },
  {
    id: "communication-002",
    category: "COMMUNICATION",
    priority: "LOW",
    text: "Virtual aircraft communication status has been updated.",
  },
  {
    id: "camera-001",
    category: "CAMERA",
    priority: "NORMAL",
    text: "Virtual camera monitoring system is ready.",
  },
  {
    id: "mission-001",
    category: "MISSION",
    priority: "NORMAL",
    text: "Mission control is ready. No active mission has been selected.",
  },
  {
    id: "mission-002",
    category: "MISSION",
    priority: "LOW",
    text: "Mission planning module is available.",
  },
];

// ============================================
// DEFAULT SETTINGS
// ============================================

const DEFAULT_SETTINGS: VoiceSettings = {
  enabled: true,
  volume: 0.85,
  rate: 1,
  pitch: 1,
  interval: 8000,
  voiceURI: "",
  enabledCategories: [
    "SYSTEM",
    "FLIGHT",
    "NAVIGATION",
    "BATTERY",
    "COMMUNICATION",
    "CAMERA",
    "MISSION",
    "WARNING",
  ],
  repeatAnnouncements: true,
};

const MAX_HISTORY = 30;

// ============================================
// VOICE ENGINE
// ============================================

class VoiceEngine {
  private synthesis: SpeechSynthesis | null = null;

  private state: VoiceEngineState = {
    status: "IDLE",
    isEnabled: false,
    currentMessage: null,
    lastMessage: null,
    history: [],
    availableVoices: [],
    settings: { ...DEFAULT_SETTINGS },
    error: null,
  };

  private listeners = new Set<() => void>();

  private timer: ReturnType<typeof setTimeout> | null = null;

  private currentUtterance: SpeechSynthesisUtterance | null = null;

  private lastAnnouncementId: string | null = null;

  private initialized = false;

  // ==========================================
  // INITIALIZATION
  // ==========================================

  initialize(): boolean {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      this.setState({
        error: "Speech synthesis is not supported by this browser.",
      });

      return false;
    }

    if (this.initialized) {
      return true;
    }

    this.synthesis = window.speechSynthesis;

    this.loadVoices();

    this.synthesis.addEventListener("voiceschanged", this.handleVoicesChanged);

    this.initialized = true;

    return true;
  }

  private handleVoicesChanged = (): void => {
    this.loadVoices();
  };

  private loadVoices(): void {
    if (!this.synthesis) return;

    const voices = this.synthesis.getVoices();

    this.setState({
      availableVoices: voices,
    });
  }

  // ==========================================
  // STATE MANAGEMENT
  // ==========================================

  getState = (): VoiceEngineState => {
    return this.state;
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  };

  private setState(updates: Partial<VoiceEngineState>): void {
    this.state = {
      ...this.state,
      ...updates,
    };

    this.listeners.forEach((listener) => listener());
  }

  // ==========================================
  // START CONTINUOUS ANNOUNCEMENTS
  // ==========================================

  start(): boolean {
    if (!this.initialize()) {
      return false;
    }

    if (this.state.status === "SPEAKING") {
      return true;
    }

    if (this.state.status === "PAUSED") {
      return this.resume();
    }

    this.clearTimer();

    this.setState({
      isEnabled: true,
      status: "IDLE",
      error: null,
    });

    this.speakNext();

    return true;
  }

  // ==========================================
  // STOP ANNOUNCEMENTS
  // ==========================================

  stop(): void {
    this.clearTimer();

    if (this.synthesis) {
      this.synthesis.cancel();
    }

    this.currentUtterance = null;

    this.setState({
      isEnabled: false,
      status: "STOPPED",
      currentMessage: null,
    });
  }

  // ==========================================
  // PAUSE ANNOUNCEMENTS
  // ==========================================

  pause(): void {
    if (!this.synthesis || !this.state.isEnabled) {
      return;
    }

    this.clearTimer();

    this.synthesis.pause();

    this.setState({
      status: "PAUSED",
    });
  }

  // ==========================================
  // RESUME ANNOUNCEMENTS
  // ==========================================

  resume(): boolean {
    if (!this.synthesis) {
      return false;
    }

    if (this.state.status !== "PAUSED") {
      return false;
    }

    this.synthesis.resume();

    this.setState({
      status: "SPEAKING",
      isEnabled: true,
    });

    return true;
  }

  // ==========================================
  // SPEAK NEXT RANDOM ANNOUNCEMENT
  // ==========================================

  private speakNext(): void {
    if (!this.synthesis || !this.state.isEnabled) {
      return;
    }

    const announcement = this.getRandomAnnouncement();

    if (!announcement) {
      this.setState({
        status: "IDLE",
        currentMessage: null,
        error: "No announcements available for the enabled categories.",
      });

      return;
    }

    this.speak(announcement);
  }

  // ==========================================
  // SELECT RANDOM MESSAGE
  // ==========================================

  private getRandomAnnouncement(): VoiceAnnouncement | null {
    const { enabledCategories } = this.state.settings;

    let available = ANNOUNCEMENTS.filter((announcement) =>
      enabledCategories.includes(announcement.category),
    );

    if (!available.length) {
      return null;
    }

    if (
      !this.state.settings.repeatAnnouncements &&
      this.state.history.length >= ANNOUNCEMENTS.length
    ) {
      available = available.filter(
        (announcement) =>
          !this.state.history.some((item) => item.id === announcement.id),
      );
    }

    // Avoid repeating the immediately previous announcement.
    if (available.length > 1) {
      available = available.filter(
        (announcement) => announcement.id !== this.lastAnnouncementId,
      );
    }

    if (!available.length) {
      return null;
    }

    const index = Math.floor(Math.random() * available.length);

    return available[index];
  }

  // ==========================================
  // SPEAK ANNOUNCEMENT
  // ==========================================

  private speak(announcement: VoiceAnnouncement): void {
    if (!this.synthesis || !this.state.isEnabled) {
      return;
    }

    this.clearTimer();

    // Cancel any previous speech before speaking another.
    this.synthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(announcement.text);

    const settings = this.state.settings;

    utterance.volume = this.clamp(settings.volume, 0, 1);
    utterance.rate = this.clamp(settings.rate, 0.1, 10);
    utterance.pitch = this.clamp(settings.pitch, 0, 2);

    const selectedVoice = this.state.availableVoices.find(
      (voice) => voice.voiceURI === settings.voiceURI,
    );

    if (selectedVoice) {
      utterance.voice = selectedVoice;
      utterance.lang = selectedVoice.lang;
    }

    utterance.onstart = () => {
      if (this.currentUtterance !== utterance) return;

      this.setState({
        status: "SPEAKING",
        currentMessage: announcement,
        error: null,
      });
    };

    utterance.onend = () => {
      if (this.currentUtterance !== utterance) return;

      this.currentUtterance = null;

      this.lastAnnouncementId = announcement.id;

      const history = [announcement, ...this.state.history].slice(
        0,
        MAX_HISTORY,
      );

      this.setState({
        status: "IDLE",
        currentMessage: null,
        lastMessage: announcement,
        history,
      });

      // Wait before selecting the next message.
      if (this.state.isEnabled) {
        this.timer = setTimeout(() => {
          this.speakNext();
        }, this.state.settings.interval);
      }
    };

    utterance.onerror = (event) => {
      if (this.currentUtterance !== utterance) return;

      this.currentUtterance = null;

      if (event.error === "canceled" || event.error === "interrupted") {
        return;
      }

      this.setState({
        status: "IDLE",
        currentMessage: null,
        error: `Speech error: ${event.error}`,
      });

      if (this.state.isEnabled) {
        this.timer = setTimeout(() => {
          this.speakNext();
        }, this.state.settings.interval);
      }
    };

    this.currentUtterance = utterance;

    this.synthesis.speak(utterance);
  }

  // ==========================================
  // SPEAK CUSTOM MESSAGE
  // ==========================================

  speakCustom(
    text: string,
    category: VoiceCategory = "SYSTEM",
    priority: VoicePriority = "NORMAL",
  ): boolean {
    if (!text.trim()) return false;

    if (!this.initialize()) return false;

    const announcement: VoiceAnnouncement = {
      id: `custom-${Date.now()}`,
      category,
      priority,
      text: text.trim(),
    };

    this.speak(announcement);

    return true;
  }

  // ==========================================
  // SETTINGS
  // ==========================================

  updateSettings(updates: Partial<VoiceSettings>): void {
    const settings = {
      ...this.state.settings,
      ...updates,
    };

    settings.volume = this.clamp(settings.volume, 0, 1);
    settings.rate = this.clamp(settings.rate, 0.1, 10);
    settings.pitch = this.clamp(settings.pitch, 0, 2);
    settings.interval = Math.max(1000, settings.interval);

    this.setState({ settings });
  }

  setVoice(voiceURI: string): void {
    this.updateSettings({ voiceURI });
  }

  setVolume(volume: number): void {
    this.updateSettings({ volume });
  }

  setRate(rate: number): void {
    this.updateSettings({ rate });
  }

  setPitch(pitch: number): void {
    this.updateSettings({ pitch });
  }

  setInterval(interval: number): void {
    this.updateSettings({ interval });
  }

  setCategories(categories: VoiceCategory[]): void {
    this.updateSettings({
      enabledCategories: categories,
    });
  }

  // ==========================================
  // MANUAL ANNOUNCEMENT
  // ==========================================

  announceSystemStatus(): void {
    this.speakCustom(
      "Phantom Core system status check completed. All virtual simulation modules are operational.",
      "SYSTEM",
      "NORMAL",
    );
  }

  announceBatteryWarning(droneName: string, battery: number): void {
    this.speakCustom(
      `Warning. ${droneName} battery level is ${Math.round(battery)} percent.`,
      "WARNING",
      "HIGH",
    );
  }

  announceSignalWarning(droneName: string): void {
    this.speakCustom(
      `Communication warning. ${droneName} has a weak simulated signal.`,
      "WARNING",
      "HIGH",
    );
  }

  announceDroneStatus(droneName: string, status: string): void {
    this.speakCustom(
      `${droneName} status updated. Current status: ${status}.`,
      "FLIGHT",
      "NORMAL",
    );
  }

  // ==========================================
  // HISTORY
  // ==========================================

  clearHistory(): void {
    this.lastAnnouncementId = null;

    this.setState({
      history: [],
      lastMessage: null,
    });
  }

  // ==========================================
  // HELPERS
  // ==========================================

  private clearTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
  }

  // ==========================================
  // DESTROY
  // ==========================================

  destroy(): void {
    this.stop();

    if (this.synthesis) {
      this.synthesis.removeEventListener(
        "voiceschanged",
        this.handleVoicesChanged,
      );
    }

    this.listeners.clear();

    this.initialized = false;
    this.synthesis = null;
  }
}

// ============================================
// SINGLETON INSTANCE
// ============================================

export const voiceEngine = new VoiceEngine();

// ============================================
// PUBLIC ACTIONS
// ============================================

export const voiceActions = {
  initialize: () => voiceEngine.initialize(),

  start: () => voiceEngine.start(),

  stop: () => voiceEngine.stop(),

  pause: () => voiceEngine.pause(),

  resume: () => voiceEngine.resume(),

  speak: (text: string, category?: VoiceCategory, priority?: VoicePriority) =>
    voiceEngine.speakCustom(text, category, priority),

  updateSettings: (settings: Partial<VoiceSettings>) =>
    voiceEngine.updateSettings(settings),

  setVoice: (voiceURI: string) => voiceEngine.setVoice(voiceURI),

  setVolume: (volume: number) => voiceEngine.setVolume(volume),

  setRate: (rate: number) => voiceEngine.setRate(rate),

  setPitch: (pitch: number) => voiceEngine.setPitch(pitch),

  setInterval: (interval: number) => voiceEngine.setInterval(interval),

  setCategories: (categories: VoiceCategory[]) =>
    voiceEngine.setCategories(categories),

  announceSystemStatus: () => voiceEngine.announceSystemStatus(),

  announceBatteryWarning: (droneName: string, battery: number) =>
    voiceEngine.announceBatteryWarning(droneName, battery),

  announceSignalWarning: (droneName: string) =>
    voiceEngine.announceSignalWarning(droneName),

  announceDroneStatus: (droneName: string, status: string) =>
    voiceEngine.announceDroneStatus(droneName, status),

  clearHistory: () => voiceEngine.clearHistory(),

  getState: () => voiceEngine.getState(),

  subscribe: (listener: () => void) => voiceEngine.subscribe(listener),

  destroy: () => voiceEngine.destroy(),
};
