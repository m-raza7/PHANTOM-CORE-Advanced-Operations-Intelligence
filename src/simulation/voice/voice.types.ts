/* src/simulation/voice/voice.types.ts */

// ============================================
// VOICE CATEGORIES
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

// ============================================
// VOICE PRIORITY
// ============================================

export type VoicePriority = "LOW" | "NORMAL" | "HIGH" | "CRITICAL";

// ============================================
// VOICE ENGINE STATUS
// ============================================

export type VoiceEngineStatus = "IDLE" | "SPEAKING" | "PAUSED" | "STOPPED";

// ============================================
// ANNOUNCEMENT TYPES
// ============================================

export interface VoiceAnnouncement {
  id: string;
  category: VoiceCategory;
  priority: VoicePriority;
  text: string;
  timestamp?: number;
  droneId?: string;
  source?: "SYSTEM" | "SIMULATION" | "CUSTOM" | "TELEMETRY";
}

// ============================================
// VOICE SETTINGS
// ============================================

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

// ============================================
// VOICE ENGINE STATE
// ============================================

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
// VOICE ENGINE OPTIONS
// ============================================

export interface VoiceEngineOptions {
  autoInitialize?: boolean;
  autoStart?: boolean;
  defaultSettings?: Partial<VoiceSettings>;
}

// ============================================
// VOICE ANNOUNCEMENT OPTIONS
// ============================================

export interface VoiceAnnouncementOptions {
  category?: VoiceCategory;
  priority?: VoicePriority;
  droneId?: string;
  source?: VoiceAnnouncement["source"];
}

// ============================================
// VOICE CATEGORY CONFIGURATION
// ============================================

export interface VoiceCategoryConfig {
  id: VoiceCategory;
  label: string;
  description: string;
  enabledByDefault?: boolean;
}

// ============================================
// VOICE MESSAGE FILTERS
// ============================================

export interface VoiceMessageFilters {
  categories?: VoiceCategory[];
  priorities?: VoicePriority[];
  droneId?: string;
  source?: VoiceAnnouncement["source"];
  search?: string;
}

// ============================================
// VOICE HISTORY
// ============================================

export interface VoiceHistoryEntry extends VoiceAnnouncement {
  timestamp: number;
  completedAt?: number;
  duration?: number;
}

// ============================================
// VOICE STATISTICS
// ============================================

export interface VoiceStatistics {
  totalAnnouncements: number;
  systemAnnouncements: number;
  warningAnnouncements: number;
  criticalAnnouncements: number;
  lastAnnouncementAt: number | null;
  announcementsByCategory: Record<VoiceCategory, number>;
}

// ============================================
// VOICE ERROR
// ============================================

export type VoiceErrorCode =
  | "NOT_SUPPORTED"
  | "INITIALIZATION_FAILED"
  | "VOICE_NOT_FOUND"
  | "SPEECH_FAILED"
  | "INVALID_MESSAGE"
  | "ENGINE_UNAVAILABLE";

export interface VoiceError {
  code: VoiceErrorCode;
  message: string;
  timestamp: number;
}

// ============================================
// VOICE ENGINE EVENTS
// ============================================

export type VoiceEngineEventType =
  | "INITIALIZED"
  | "STARTED"
  | "STOPPED"
  | "PAUSED"
  | "RESUMED"
  | "SPEECH_STARTED"
  | "SPEECH_ENDED"
  | "SPEECH_ERROR"
  | "SETTINGS_UPDATED"
  | "MESSAGE_ADDED"
  | "HISTORY_CLEARED";

export interface VoiceEngineEvent {
  id: string;
  type: VoiceEngineEventType;
  timestamp: number;
  message?: VoiceAnnouncement;
  error?: VoiceError;
  metadata?: Record<string, unknown>;
}

// ============================================
// VOICE CONTROL ACTIONS
// ============================================

export interface VoiceControls {
  start: () => boolean;
  stop: () => void;
  pause: () => void;
  resume: () => boolean;
  toggle: () => void;
}

// ============================================
// VOICE SETTINGS ACTIONS
// ============================================

export interface VoiceSettingsControls {
  updateSettings: (settings: Partial<VoiceSettings>) => void;
  setVoice: (voiceURI: string) => void;
  setVolume: (volume: number) => void;
  setRate: (rate: number) => void;
  setPitch: (pitch: number) => void;
  setInterval: (interval: number) => void;
  setCategories: (categories: VoiceCategory[]) => void;
}

// ============================================
// VOICE ASSISTANT RETURN TYPE
// ============================================

export interface VoiceAssistantState {
  snapshot: VoiceEngineState;

  status: VoiceEngineStatus;
  isEnabled: boolean;
  isSupported: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  isStopped: boolean;
  isIdle: boolean;

  currentMessage: VoiceAnnouncement | null;
  lastMessage: VoiceAnnouncement | null;

  availableVoices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;

  settings: VoiceSettings;
  volume: number;
  rate: number;
  pitch: number;
  interval: number;
  enabledCategories: VoiceCategory[];

  history: VoiceAnnouncement[];
  historyCount: number;

  error: string | null;
}

// ============================================
// VOICE ENGINE CALLBACKS
// ============================================

export type VoiceEventListener = () => void;

export type VoiceMessageCallback = (announcement: VoiceAnnouncement) => void;

export type VoiceErrorCallback = (error: VoiceError) => void;
