/* src/simulation/voice/useVoiceAssistant.ts */

import { useCallback, useEffect, useSyncExternalStore } from "react";

import {
  voiceEngine,
  voiceActions,
  type VoiceCategory,
  type VoicePriority,
  type VoiceSettings,
} from "./voice.engine";

// ============================================
// TYPES
// ============================================

export interface UseVoiceAssistantOptions {
  autoInitialize?: boolean;
}

export function useVoiceAssistant(options: UseVoiceAssistantOptions = {}) {
  const { autoInitialize = true } = options;

  // ==========================================
  // SUBSCRIBE TO VOICE ENGINE
  // ==========================================

  const subscribe = useCallback(
    (callback: () => void) => voiceEngine.subscribe(callback),
    [],
  );

  const getSnapshot = useCallback(() => voiceEngine.getState(), []);

  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  // ==========================================
  // INITIALIZE ENGINE
  // ==========================================

  useEffect(() => {
    if (autoInitialize) {
      voiceActions.initialize();
    }
  }, [autoInitialize]);

  // ==========================================
  // VOICE CONTROLS
  // ==========================================

  const start = useCallback(() => {
    return voiceActions.start();
  }, []);

  const stop = useCallback(() => {
    voiceActions.stop();
  }, []);

  const pause = useCallback(() => {
    voiceActions.pause();
  }, []);

  const resume = useCallback(() => {
    return voiceActions.resume();
  }, []);

  const toggle = useCallback(() => {
    const currentStatus = voiceEngine.getState().status;

    if (currentStatus === "SPEAKING") {
      voiceActions.pause();
      return;
    }

    if (currentStatus === "PAUSED") {
      voiceActions.resume();
      return;
    }

    voiceActions.start();
  }, []);

  // ==========================================
  // CUSTOM ANNOUNCEMENTS
  // ==========================================

  const speak = useCallback(
    (
      text: string,
      category: VoiceCategory = "SYSTEM",
      priority: VoicePriority = "NORMAL",
    ) => {
      return voiceActions.speak(text, category, priority);
    },
    [],
  );

  // ==========================================
  // SETTINGS
  // ==========================================

  const updateSettings = useCallback((settings: Partial<VoiceSettings>) => {
    voiceActions.updateSettings(settings);
  }, []);

  const setVoice = useCallback((voiceURI: string) => {
    voiceActions.setVoice(voiceURI);
  }, []);

  const setVolume = useCallback((volume: number) => {
    voiceActions.setVolume(volume);
  }, []);

  const setRate = useCallback((rate: number) => {
    voiceActions.setRate(rate);
  }, []);

  const setPitch = useCallback((pitch: number) => {
    voiceActions.setPitch(pitch);
  }, []);

  const setInterval = useCallback((interval: number) => {
    voiceActions.setInterval(interval);
  }, []);

  const setCategories = useCallback((categories: VoiceCategory[]) => {
    voiceActions.setCategories(categories);
  }, []);

  // ==========================================
  // SYSTEM ANNOUNCEMENTS
  // ==========================================

  const announceSystemStatus = useCallback(() => {
    voiceActions.announceSystemStatus();
  }, []);

  const announceBatteryWarning = useCallback(
    (droneName: string, battery: number) => {
      voiceActions.announceBatteryWarning(droneName, battery);
    },
    [],
  );

  const announceSignalWarning = useCallback((droneName: string) => {
    voiceActions.announceSignalWarning(droneName);
  }, []);

  const announceDroneStatus = useCallback(
    (droneName: string, status: string) => {
      voiceActions.announceDroneStatus(droneName, status);
    },
    [],
  );

  // ==========================================
  // HISTORY
  // ==========================================

  const clearHistory = useCallback(() => {
    voiceActions.clearHistory();
  }, []);

  // ==========================================
  // DERIVED STATE
  // ==========================================

  const isSpeaking = snapshot.status === "SPEAKING";
  const isPaused = snapshot.status === "PAUSED";
  const isStopped = snapshot.status === "STOPPED";
  const isIdle = snapshot.status === "IDLE";

  const isSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  const currentMessage = snapshot.currentMessage;
  const lastMessage = snapshot.lastMessage;

  const history = snapshot.history;
  const availableVoices = snapshot.availableVoices;
  const settings = snapshot.settings;

  const selectedVoice =
    availableVoices.find((voice) => voice.voiceURI === settings.voiceURI) ??
    null;

  const historyCount = history.length;

  // ==========================================
  // RETURN API
  // ==========================================

  return {
    // State
    snapshot,
    status: snapshot.status,
    isEnabled: snapshot.isEnabled,
    isSupported,
    isSpeaking,
    isPaused,
    isStopped,
    isIdle,

    // Current announcement
    currentMessage,
    lastMessage,

    // Voice information
    availableVoices,
    selectedVoice,

    // Settings
    settings,
    volume: settings.volume,
    rate: settings.rate,
    pitch: settings.pitch,
    interval: settings.interval,
    enabledCategories: settings.enabledCategories,

    // History
    history,
    historyCount,

    // Error
    error: snapshot.error,

    // Main controls
    start,
    stop,
    pause,
    resume,
    toggle,

    // Speech
    speak,

    // Settings controls
    updateSettings,
    setVoice,
    setVolume,
    setRate,
    setPitch,
    setInterval,
    setCategories,

    // Announcements
    announceSystemStatus,
    announceBatteryWarning,
    announceSignalWarning,
    announceDroneStatus,

    // History controls
    clearHistory,
  };
}
