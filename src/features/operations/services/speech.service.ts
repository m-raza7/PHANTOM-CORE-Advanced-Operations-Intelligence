/* =========================================================
   PHANTOM CORE — SPEECH SERVICE
   Browser-based text-to-speech engine.

   This service only speaks information supplied by the
   application. It does not control physical aircraft.
========================================================= */

export interface SpeechOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  voiceURI?: string;
  interrupt?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface SpeechVoice {
  name: string;
  lang: string;
  voiceURI: string;
  default: boolean;
  localService: boolean;
}

interface SpeechDefaults {
  rate: number;
  pitch: number;
  volume: number;
  voiceURI?: string;
}

const DEFAULT_SETTINGS: SpeechDefaults = {
  rate: 1,
  pitch: 1,
  volume: 1,
};

let speechDefaults: SpeechDefaults = { ...DEFAULT_SETTINGS };

let activeUtterance: SpeechSynthesisUtterance | null = null;
let pendingSpeechTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Check whether browser speech synthesis is available.
 */
export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window
  );
}

/**
 * Return all voices available in the current browser/device.
 */
export function getAvailableVoices(): SpeechVoice[] {
  if (!isSpeechSupported()) return [];

  return window.speechSynthesis.getVoices().map((voice) => ({
    name: voice.name,
    lang: voice.lang,
    voiceURI: voice.voiceURI,
    default: voice.default,
    localService: voice.localService,
  }));
}

/**
 * Subscribe to voice availability changes.
 * Some browsers load voices asynchronously.
 */
export function onVoicesChanged(
  callback: (voices: SpeechVoice[]) => void,
): () => void {
  if (!isSpeechSupported()) return () => {};

  const synthesis = window.speechSynthesis;

  const handleVoicesChanged = () => {
    callback(getAvailableVoices());
  };

  synthesis.addEventListener("voiceschanged", handleVoicesChanged);

  // Load currently available voices immediately.
  handleVoicesChanged();

  return () => {
    synthesis.removeEventListener("voiceschanged", handleVoicesChanged);
  };
}

/**
 * Update default speech settings.
 */
export function setSpeechDefaults(settings: Partial<SpeechDefaults>): void {
  speechDefaults = {
    ...speechDefaults,
    ...settings,
    rate: clamp(settings.rate ?? speechDefaults.rate, 0.5, 2),
    pitch: clamp(settings.pitch ?? speechDefaults.pitch, 0, 2),
    volume: clamp(settings.volume ?? speechDefaults.volume, 0, 1),
  };
}

/**
 * Read current speech settings.
 */
export function getSpeechDefaults(): Readonly<SpeechDefaults> {
  return { ...speechDefaults };
}

/**
 * Speak a message using the browser's speech engine.
 *
 * By default, a new message interrupts the previous one.
 * Set interrupt:false to add the message to the speech queue.
 */
export function speak(message: string, options: SpeechOptions = {}): boolean {
  if (!isSpeechSupported()) {
    options.onError?.("Speech synthesis is not supported in this browser.");
    return false;
  }

  const text = message.trim();

  if (!text) return false;

  const synthesis = window.speechSynthesis;

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.rate = clamp(options.rate ?? speechDefaults.rate, 0.5, 2);

  utterance.pitch = clamp(options.pitch ?? speechDefaults.pitch, 0, 2);

  utterance.volume = clamp(options.volume ?? speechDefaults.volume, 0, 1);

  // Select the requested voice if it is currently available.
  const voices = synthesis.getVoices();

  const requestedVoiceURI = options.voiceURI ?? speechDefaults.voiceURI;

  const selectedVoice = requestedVoiceURI
    ? voices.find((voice) => voice.voiceURI === requestedVoiceURI)
    : (voices.find((voice) => voice.default) ?? voices[0]);

  if (selectedVoice) {
    utterance.voice = selectedVoice;
    utterance.lang = selectedVoice.lang;
  } else {
    utterance.lang = "en-US";
  }

  utterance.onstart = () => {
    activeUtterance = utterance;
    options.onStart?.();
  };

  utterance.onend = () => {
    if (activeUtterance === utterance) {
      activeUtterance = null;
    }

    options.onEnd?.();
  };

  utterance.onerror = (event) => {
    if (activeUtterance === utterance) {
      activeUtterance = null;
    }

    // These are normal when speech is intentionally interrupted.
    if (event.error !== "canceled" && event.error !== "interrupted") {
      options.onError?.(`Speech error: ${event.error}`);
    }
  };

  if (options.interrupt !== false) {
    // Cancel any previously scheduled or active speech.
    if (pendingSpeechTimer !== null) {
      clearTimeout(pendingSpeechTimer);
      pendingSpeechTimer = null;
    }

    synthesis.cancel();
    activeUtterance = null;

    // Chrome can occasionally fail when speak() is called
    // immediately after cancel(). A short delay helps.
    pendingSpeechTimer = setTimeout(() => {
      pendingSpeechTimer = null;

      if (!isSpeechSupported()) return;

      synthesis.resume();
      synthesis.speak(utterance);
    }, 100);
  } else {
    // Preserve the existing speech queue.
    synthesis.speak(utterance);
  }

  return true;
}

/**
 * Stop current speech and clear the speech queue.
 */
export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;

  if (pendingSpeechTimer !== null) {
    clearTimeout(pendingSpeechTimer);
    pendingSpeechTimer = null;
  }

  activeUtterance = null;

  window.speechSynthesis.cancel();
}

/**
 * Pause current speech.
 */
export function pauseSpeaking(): void {
  if (!isSpeechSupported()) return;

  window.speechSynthesis.pause();
}

/**
 * Resume paused speech.
 */
export function resumeSpeaking(): void {
  if (!isSpeechSupported()) return;

  window.speechSynthesis.resume();
}

/**
 * Check whether speech is currently active.
 */
export function isSpeaking(): boolean {
  if (!isSpeechSupported()) return false;

  return window.speechSynthesis.speaking;
}

/**
 * Check whether speech is paused.
 */
export function isSpeechPaused(): boolean {
  if (!isSpeechSupported()) return false;

  return window.speechSynthesis.paused;
}

/**
 * Restore default speech settings.
 */
export function resetSpeechSettings(): void {
  speechDefaults = { ...DEFAULT_SETTINGS };
}

/**
 * Keep values inside supported ranges.
 */
function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}
