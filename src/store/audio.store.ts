import { useSyncExternalStore } from "react";

interface AudioState {
  enabled: boolean;
}

const INITIAL_STATE: AudioState = {
  enabled: false,
};

let state: AudioState = INITIAL_STATE;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): AudioState {
  return state;
}

function getServerSnapshot(): AudioState {
  return INITIAL_STATE;
}

function notify() {
  listeners.forEach((listener) => listener());
}

export const audioActions = {
  setEnabled(enabled: boolean) {
    if (state.enabled === enabled) return;
    state = { ...state, enabled };
    notify();
  },

  toggle() {
    audioActions.setEnabled(!state.enabled);
  },

  getState() {
    return state;
  },
};

export function useAudioStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
