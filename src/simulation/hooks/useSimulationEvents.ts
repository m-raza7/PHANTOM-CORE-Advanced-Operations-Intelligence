import { useCallback, useMemo, useSyncExternalStore } from "react";

import { eventBus } from "../events/event-bus";

import type {
  SimulationEvent,
  SimulationEventCategory,
  SimulationEventSeverity,
  SimulationEventType,
} from "../events/event.types";

// ============================================================
// PHANTOM CORE — USE SIMULATION EVENTS
// ============================================================

export interface SimulationEventFilters {
  severity?: SimulationEventSeverity;
  category?: SimulationEventCategory;
  droneId?: string;
  type?: SimulationEventType;
}

export interface UseSimulationEventsOptions {
  limit?: number;
  filters?: SimulationEventFilters;
}

export interface UseSimulationEventsReturn {
  events: SimulationEvent[];
  latestEvent: SimulationEvent | null;

  totalEvents: number;
  criticalCount: number;
  warningCount: number;
  successCount: number;
  infoCount: number;

  // Convenient grouped statistics
  counts: {
    total: number;
    critical: number;
    warning: number;
    success: number;
    info: number;
  };

  clearEvents: () => void;

  getEventsByDrone: (droneId: string) => SimulationEvent[];
  getEventsBySeverity: (severity: SimulationEventSeverity) => SimulationEvent[];
  getEventsByCategory: (category: SimulationEventCategory) => SimulationEvent[];
  getEventsByType: (type: SimulationEventType) => SimulationEvent[];

  subscribeToEvent: (
    type: SimulationEventType,
    callback: (event: SimulationEvent) => void,
  ) => () => void;

  subscribeToAllEvents: (
    callback: (event: SimulationEvent) => void,
  ) => () => void;
}

// ============================================================
// EXTERNAL STORE SUBSCRIPTION
// ============================================================

let cachedEvents: SimulationEvent[] = eventBus.getHistory();

const listeners = new Set<() => void>();

let unsubscribeFromBus: (() => void) | null = null;

function notifyReactSubscribers(): void {
  listeners.forEach((listener) => listener());
}

function handleBusEvent(): void {
  cachedEvents = eventBus.getHistory();
  notifyReactSubscribers();
}

function ensureBusSubscription(): void {
  if (unsubscribeFromBus !== null) return;

  // Refresh the snapshot before React subscribes.
  cachedEvents = eventBus.getHistory();

  unsubscribeFromBus = eventBus.onAny(() => {
    handleBusEvent();
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  ensureBusSubscription();

  return () => {
    listeners.delete(listener);

    // Remove the bus listener when no React consumers remain.
    if (listeners.size === 0 && unsubscribeFromBus !== null) {
      unsubscribeFromBus();
      unsubscribeFromBus = null;
    }
  };
}

function getSnapshot(): SimulationEvent[] {
  return cachedEvents;
}

// ============================================================
// HOOK
// ============================================================

export function useSimulationEvents(
  options: UseSimulationEventsOptions = {},
): UseSimulationEventsReturn {
  const { limit, filters } = options;

  const severityFilter = filters?.severity;
  const categoryFilter = filters?.category;
  const droneFilter = filters?.droneId;
  const typeFilter = filters?.type;

  const allEvents = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  // ----------------------------------------------------------
  // FILTER EVENTS
  // ----------------------------------------------------------

  const events = useMemo(() => {
    let result = allEvents;

    if (severityFilter) {
      result = result.filter((event) => event.severity === severityFilter);
    }

    if (categoryFilter) {
      result = result.filter((event) => event.category === categoryFilter);
    }

    if (droneFilter) {
      result = result.filter((event) => event.droneId === droneFilter);
    }

    if (typeFilter) {
      result = result.filter((event) => event.type === typeFilter);
    }

    if (typeof limit === "number" && limit >= 0) {
      result = limit === 0 ? [] : result.slice(-limit);
    }

    return result;
  }, [
    allEvents,
    severityFilter,
    categoryFilter,
    droneFilter,
    typeFilter,
    limit,
  ]);

  // ----------------------------------------------------------
  // LATEST EVENT
  // ----------------------------------------------------------

  const latestEvent = events.length > 0 ? events[events.length - 1] : null;

  // ----------------------------------------------------------
  // EVENT STATISTICS
  // ----------------------------------------------------------

  const counts = useMemo(() => {
    return {
      total: events.length,
      critical: events.filter((event) => event.severity === "CRITICAL").length,
      warning: events.filter((event) => event.severity === "WARNING").length,
      success: events.filter((event) => event.severity === "SUCCESS").length,
      info: events.filter((event) => event.severity === "INFO").length,
    };
  }, [events]);

  // ----------------------------------------------------------
  // CLEAR EVENT HISTORY
  // ----------------------------------------------------------

  const clearEvents = useCallback(() => {
    eventBus.clearHistory();

    cachedEvents = eventBus.getHistory();

    notifyReactSubscribers();
  }, []);

  // ----------------------------------------------------------
  // EVENT QUERY HELPERS
  // ----------------------------------------------------------

  const getEventsByDrone = useCallback(
    (droneId: string) => {
      return events.filter((event) => event.droneId === droneId);
    },
    [events],
  );

  const getEventsBySeverity = useCallback(
    (severity: SimulationEventSeverity) => {
      return events.filter((event) => event.severity === severity);
    },
    [events],
  );

  const getEventsByCategory = useCallback(
    (category: SimulationEventCategory) => {
      return events.filter((event) => event.category === category);
    },
    [events],
  );

  const getEventsByType = useCallback(
    (type: SimulationEventType) => {
      return events.filter((event) => event.type === type);
    },
    [events],
  );

  // ----------------------------------------------------------
  // DIRECT EVENT SUBSCRIPTIONS
  // ----------------------------------------------------------

  const subscribeToEvent = useCallback(
    (type: SimulationEventType, callback: (event: SimulationEvent) => void) => {
      return eventBus.on(type, callback);
    },
    [],
  );

  const subscribeToAllEvents = useCallback(
    (callback: (event: SimulationEvent) => void) => {
      return eventBus.onAny(callback);
    },
    [],
  );

  // ----------------------------------------------------------
  // RETURN
  // ----------------------------------------------------------

  return {
    events,
    latestEvent,

    totalEvents: counts.total,
    criticalCount: counts.critical,
    warningCount: counts.warning,
    successCount: counts.success,
    infoCount: counts.info,

    counts,

    clearEvents,

    getEventsByDrone,
    getEventsBySeverity,
    getEventsByCategory,
    getEventsByType,

    subscribeToEvent,
    subscribeToAllEvents,
  };
}

export default useSimulationEvents;
