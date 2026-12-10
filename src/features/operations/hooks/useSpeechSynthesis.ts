import { useCallback, useEffect, useState } from "react";

import {
  getAvailableVoices,
  getSpeechDefaults,
  isSpeechSupported,
  isSpeaking,
  isSpeechPaused,
  onVoicesChanged,
  pauseSpeaking,
  resetSpeechSettings,
  resumeSpeaking,
  setSpeechDefaults,
  speak as speakText,
  stopSpeaking,
  type SpeechOptions,
  type SpeechVoice,
} from "../services/speech.service";

// ============================================
// TYPES
// ============================================

export type SpeechStatus = "IDLE" | "SPEAKING" | "PAUSED" | "ERROR";

interface UseSpeechSynthesisReturn {
  supported: boolean;
  voices: SpeechVoice[];
  selectedVoice: string;
  status: SpeechStatus;
  speaking: boolean;
  paused: boolean;
  rate: number;
  pitch: number;
  volume: number;
  setVoice: (voiceURI: string) => void;
  setRate: (rate: number) => void;
  setPitch: (pitch: number) => void;
  setVolume: (volume: number) => void;
  speak: (message: string, options?: SpeechOptions) => boolean;
  stop: () => void;
  pause: () => void;
  resume: () => void;
  resetSettings: () => void;
}

// ============================================
// HOOK
// ============================================

export function useSpeechSynthesis(): UseSpeechSynthesisReturn {
  const supported = isSpeechSupported();
  const defaults = getSpeechDefaults();

  const [voices, setVoices] = useState<SpeechVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState(defaults.voiceURI ?? "");

  const [status, setStatus] = useState<SpeechStatus>("IDLE");

  const [rate, setRateState] = useState(defaults.rate);
  const [pitch, setPitchState] = useState(defaults.pitch);
  const [volume, setVolumeState] = useState(defaults.volume);

  // ==========================================
  // LOAD VOICES
  // ==========================================

  useEffect(() => {
    if (!supported) return;

    let mounted = true;

    const loadVoices = (availableVoices?: SpeechVoice[]) => {
      const nextVoices = availableVoices ?? getAvailableVoices();

      if (!mounted) return;

      setVoices(nextVoices);

      if (nextVoices.length === 0) return;

      setSelectedVoice((currentVoice) => {
        const currentExists = nextVoices.some(
          (voice) => voice.voiceURI === currentVoice,
        );

        if (currentExists) return currentVoice;

        const preferredVoice =
          nextVoices.find((voice) => voice.voiceURI === defaults.voiceURI) ??
          nextVoices.find(
            (voice) =>
              voice.lang.toLowerCase().startsWith("en") && voice.default,
          ) ??
          nextVoices.find((voice) =>
            voice.lang.toLowerCase().startsWith("en"),
          ) ??
          nextVoices[0];

        const voiceURI = preferredVoice?.voiceURI ?? "";

        if (voiceURI) {
          setSpeechDefaults({ voiceURI });
        }

        return voiceURI;
      });
    };

    // Load immediately. Do not rely only on voiceschanged.
    loadVoices();

    // Subscribe to later browser voice updates.
    const unsubscribe = onVoicesChanged(loadVoices);

    // Some browsers populate voices asynchronously.
    const retryTimer = window.setTimeout(() => {
      loadVoices();
    }, 500);

    return () => {
      mounted = false;
      window.clearTimeout(retryTimer);
      unsubscribe();
    };
  }, [supported]);

  // ==========================================
  // SELECT VOICE
  // ==========================================

  const setVoice = useCallback((voiceURI: string) => {
    setSelectedVoice(voiceURI);
    setSpeechDefaults({ voiceURI });
  }, []);

  // ==========================================
  // SPEECH RATE
  // ==========================================

  const setRate = useCallback((value: number) => {
    const nextValue = Math.min(2, Math.max(0.5, value));

    setRateState(nextValue);
    setSpeechDefaults({ rate: nextValue });
  }, []);

  // ==========================================
  // SPEECH PITCH
  // ==========================================

  const setPitch = useCallback((value: number) => {
    const nextValue = Math.min(2, Math.max(0, value));

    setPitchState(nextValue);
    setSpeechDefaults({ pitch: nextValue });
  }, []);

  // ==========================================
  // SPEECH VOLUME
  // ==========================================

  const setVolume = useCallback((value: number) => {
    const nextValue = Math.min(1, Math.max(0, value));

    setVolumeState(nextValue);
    setSpeechDefaults({ volume: nextValue });
  }, []);

  // ==========================================
  // SPEAK
  // ==========================================

  const speak = useCallback(
    (message: string, options: SpeechOptions = {}) => {
      if (!supported || !message.trim()) {
        setStatus("ERROR");
        return false;
      }

      // Ensure the browser is not left in a paused state.
      if (isSpeechPaused()) {
        resumeSpeaking();
      }

      const started = speakText(message, {
        ...options,
        rate: options.rate ?? rate,
        pitch: options.pitch ?? pitch,
        volume: options.volume ?? volume,
        voiceURI: options.voiceURI ?? selectedVoice,

        onStart: () => {
          setStatus("SPEAKING");
          options.onStart?.();
        },

        onEnd: () => {
          setStatus("IDLE");
          options.onEnd?.();
        },

        onError: (error) => {
          setStatus("ERROR");
          options.onError?.(error);
        },
      });

      if (!started) {
        setStatus("ERROR");
      }

      return started;
    },
    [supported, rate, pitch, volume, selectedVoice],
  );

  // ==========================================
  // STOP
  // ==========================================

  const stop = useCallback(() => {
    stopSpeaking();
    setStatus("IDLE");
  }, []);

  // ==========================================
  // PAUSE
  // ==========================================

  const pause = useCallback(() => {
    if (!supported || !isSpeaking()) return;

    pauseSpeaking();
    setStatus("PAUSED");
  }, [supported]);

  // ==========================================
  // RESUME
  // ==========================================

  const resume = useCallback(() => {
    if (!supported || !isSpeechPaused()) return;

    resumeSpeaking();
    setStatus("SPEAKING");
  }, [supported]);

  // ==========================================
  // RESET SETTINGS
  // ==========================================

  const resetSettings = useCallback(() => {
    resetSpeechSettings();

    const nextDefaults = getSpeechDefaults();

    setRateState(nextDefaults.rate);
    setPitchState(nextDefaults.pitch);
    setVolumeState(nextDefaults.volume);

    const defaultVoice =
      voices.find((voice) => voice.voiceURI === nextDefaults.voiceURI) ??
      voices.find((voice) => voice.default) ??
      voices.find((voice) => voice.lang.toLowerCase().startsWith("en")) ??
      voices[0];

    const voiceURI = defaultVoice?.voiceURI ?? "";

    setSelectedVoice(voiceURI);
    setSpeechDefaults({ voiceURI });
  }, [voices]);

  // ==========================================
  // RETURN
  // ==========================================

  return {
    supported,
    voices,
    selectedVoice,
    status,
    speaking: status === "SPEAKING" || isSpeaking(),
    paused: status === "PAUSED" || isSpeechPaused(),
    rate,
    pitch,
    volume,
    setVoice,
    setRate,
    setPitch,
    setVolume,
    speak,
    stop,
    pause,
    resume,
    resetSettings,
  };
}
