import type {
  SimulationEventPayload,
  SimulationEventListener,
  SimulationEventFilter,
} from "./event.types";

// ============================================
// CONFIGURATION
// ============================================

const MAX_EVENT_HISTORY = 500;

// ============================================
// EVENT BUS TYPES
// ============================================

type EventType = SimulationEventPayload["type"];

type Unsubscribe = () => void;

type EventBusListener = (event: SimulationEventPayload) => void;

interface ListenerEntry {
  id: number;
  callback: EventBusListener;
  once: boolean;
  active: boolean;
}

interface EventHistoryOptions {
  limit?: number;
  filter?: SimulationEventFilter;
}

// ============================================
// EVENT BUS CLASS
// ============================================

class SimulationEventBus {
  private listeners = new Map<EventType, ListenerEntry[]>();

  private globalListeners: ListenerEntry[] = [];

  private history: SimulationEventPayload[] = [];

  private listenerId = 0;

  // private dispatching = false;

  // ==========================================
  // SUBSCRIBE TO A SPECIFIC EVENT
  // ==========================================

  on<T extends SimulationEventPayload>(
    eventType: T["type"],
    callback: (event: T) => void,
  ): Unsubscribe {
    const entry: ListenerEntry = {
      id: ++this.listenerId,
      callback: callback as EventBusListener,
      once: false,
      active: true,
    };

    const existing = this.listeners.get(eventType) ?? [];

    this.listeners.set(eventType, [...existing, entry]);

    return () => {
      this.removeListener(eventType, entry.id);
    };
  }

  // ==========================================
  // SUBSCRIBE TO AN EVENT ONCE
  // ==========================================

  once<T extends SimulationEventPayload>(
    eventType: T["type"],
    callback: (event: T) => void,
  ): Unsubscribe {
    const entry: ListenerEntry = {
      id: ++this.listenerId,
      callback: callback as EventBusListener,
      once: true,
      active: true,
    };

    const existing = this.listeners.get(eventType) ?? [];

    this.listeners.set(eventType, [...existing, entry]);

    return () => {
      this.removeListener(eventType, entry.id);
    };
  }

  // ==========================================
  // SUBSCRIBE TO ALL EVENTS
  // ==========================================

  onAny(callback: SimulationEventListener): Unsubscribe {
    const entry: ListenerEntry = {
      id: ++this.listenerId,
      callback,
      once: false,
      active: true,
    };

    this.globalListeners = [...this.globalListeners, entry];

    return () => {
      entry.active = false;

      this.globalListeners = this.globalListeners.filter(
        (listener) => listener.id !== entry.id,
      );
    };
  }

  // ==========================================
  // PUBLISH AN EVENT
  // ==========================================

  emit(event: SimulationEventPayload): void {
    if (!event || typeof event.type !== "string") {
      console.warn("[PHANTOM CORE] Invalid simulation event.");
      return;
    }

    this.addToHistory(event);

    // this.dispatching = true;

    try {
      // Specific event listeners.
      const specificListeners = [...(this.listeners.get(event.type) ?? [])];

      this.dispatchListeners(specificListeners, event, event.type);

      // Global event listeners.
      const globalListeners = [...this.globalListeners];

      this.dispatchListeners(globalListeners, event);
    } finally {
      // this.dispatching = false;
      this.cleanupListeners();
    }
  }

  // ==========================================
  // DISPATCH LISTENERS
  // ==========================================

  private dispatchListeners(
    entries: ListenerEntry[],
    event: SimulationEventPayload,
    eventType?: EventType,
  ): void {
    for (const entry of entries) {
      if (!entry.active) continue;

      // Remove one-time listeners before execution.
      // This prevents duplicate calls during nested emits.
      if (entry.once) {
        entry.active = false;

        if (eventType) {
          this.removeListener(eventType, entry.id);
        } else {
          this.globalListeners = this.globalListeners.filter(
            (listener) => listener.id !== entry.id,
          );
        }
      }

      try {
        entry.callback(event);
      } catch (error) {
        console.error(
          "[PHANTOM CORE] Event listener failed:",
          event.type,
          error,
        );
      }
    }
  }

  // ==========================================
  // REMOVE A SPECIFIC LISTENER
  // ==========================================

  private removeListener(eventType: EventType, listenerId: number): void {
    const existing = this.listeners.get(eventType);

    if (!existing) return;

    const updated = existing.filter((entry) => {
      if (entry.id === listenerId) {
        entry.active = false;
        return false;
      }

      return entry.active;
    });

    if (updated.length === 0) {
      this.listeners.delete(eventType);
    } else {
      this.listeners.set(eventType, updated);
    }
  }

  // ==========================================
  // CLEANUP INACTIVE LISTENERS
  // ==========================================

  private cleanupListeners(): void {
    for (const [eventType, entries] of this.listeners.entries()) {
      const activeEntries = entries.filter((entry) => entry.active);

      if (activeEntries.length === 0) {
        this.listeners.delete(eventType);
      } else {
        this.listeners.set(eventType, activeEntries);
      }
    }

    this.globalListeners = this.globalListeners.filter((entry) => entry.active);
  }

  // ==========================================
  // EVENT HISTORY
  // ==========================================

  private addToHistory(event: SimulationEventPayload): void {
    this.history.push(event);

    if (this.history.length > MAX_EVENT_HISTORY) {
      this.history.splice(0, this.history.length - MAX_EVENT_HISTORY);
    }
  }

  // ==========================================
  // GET EVENT HISTORY
  // ==========================================

  getHistory(options: EventHistoryOptions = {}): SimulationEventPayload[] {
    const { limit, filter } = options;

    let result = [...this.history];

    if (filter) {
      result = result.filter((event) => {
        if (filter.type && event.type !== filter.type) {
          return false;
        }

        if (filter.category && event.category !== filter.category) {
          return false;
        }

        if (filter.severity && event.severity !== filter.severity) {
          return false;
        }

        if (filter.droneId && event.droneId !== filter.droneId) {
          return false;
        }

        if (filter.from !== undefined && event.timestamp < filter.from) {
          return false;
        }

        if (filter.to !== undefined && event.timestamp > filter.to) {
          return false;
        }

        if (filter.search) {
          const search = filter.search.toLowerCase();

          const searchableText = [
            event.title,
            event.message,
            event.type,
            event.category,
            event.droneId ?? "",
          ]
            .join(" ")
            .toLowerCase();

          if (!searchableText.includes(search)) {
            return false;
          }
        }

        return true;
      });
    }

    if (limit !== undefined) {
      const safeLimit = Math.max(0, Math.floor(limit));

      result = safeLimit === 0 ? [] : result.slice(-safeLimit);
    }

    return result;
  }

  // ==========================================
  // CLEAR EVENT HISTORY
  // ==========================================

  clearHistory(): void {
    this.history = [];
  }

  // ==========================================
  // LISTENER COUNT
  // ==========================================

  getListenerCount(eventType?: EventType): number {
    if (eventType) {
      return (this.listeners.get(eventType) ?? []).filter(
        (entry) => entry.active,
      ).length;
    }

    let count = this.globalListeners.filter((entry) => entry.active).length;

    for (const entries of this.listeners.values()) {
      count += entries.filter((entry) => entry.active).length;
    }

    return count;
  }

  // ==========================================
  // REMOVE ALL LISTENERS
  // ==========================================

  removeAllListeners(eventType?: EventType): void {
    if (eventType) {
      const entries = this.listeners.get(eventType) ?? [];

      entries.forEach((entry) => {
        entry.active = false;
      });

      this.listeners.delete(eventType);
      return;
    }

    this.listeners.forEach((entries) => {
      entries.forEach((entry) => {
        entry.active = false;
      });
    });

    this.globalListeners.forEach((entry) => {
      entry.active = false;
    });

    this.listeners.clear();
    this.globalListeners = [];
  }

  // ==========================================
  // RESET EVENT BUS
  // ==========================================

  reset(): void {
    this.removeAllListeners();
    this.clearHistory();
    this.listenerId = 0;
    // this.dispatching = false;
  }
}

// ============================================
// SINGLETON EVENT BUS
// ============================================

export const eventBus = new SimulationEventBus();

// ============================================
// CONVENIENCE EXPORTS
// ============================================

export const simulationEvents = {
  emit: (event: SimulationEventPayload) => eventBus.emit(event),

  on: eventBus.on.bind(eventBus),

  once: eventBus.once.bind(eventBus),

  onAny: eventBus.onAny.bind(eventBus),

  getHistory: eventBus.getHistory.bind(eventBus),

  clearHistory: eventBus.clearHistory.bind(eventBus),

  getListenerCount: eventBus.getListenerCount.bind(eventBus),

  removeAllListeners: eventBus.removeAllListeners.bind(eventBus),
};
