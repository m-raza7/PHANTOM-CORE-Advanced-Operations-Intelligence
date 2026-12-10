import { QueryClient } from "@tanstack/react-query";

// ============================================
// QUERY CLIENT CONFIGURATION
// ============================================

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Keep cached data fresh for 30 seconds
      staleTime: 30 * 1000,

      // Keep inactive cached data for 5 minutes
      gcTime: 5 * 60 * 1000,

      // Retry failed requests once
      retry: 1,

      // Delay between retries
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 5000),

      // Don't refresh every time browser gets focus
      refetchOnWindowFocus: false,

      // Refetch when network reconnects
      refetchOnReconnect: true,
    },

    mutations: {
      // Don't automatically retry commands or mutations
      retry: 0,
    },
  },
});

// ============================================
// QUERY KEYS
// ============================================

export const QUERY_KEYS = {
  drones: {
    all: ["drones"] as const,
    lists: () => ["drones", "list"] as const,
    detail: (id: string) => ["drones", "detail", id] as const,
    telemetry: (id: string) => ["drones", id, "telemetry"] as const,
  },

  missions: {
    all: ["missions"] as const,
    lists: () => ["missions", "list"] as const,
    detail: (id: string) => ["missions", "detail", id] as const,
  },

  fleet: {
    all: ["fleet"] as const,
    overview: () => ["fleet", "overview"] as const,
  },

  analytics: {
    all: ["analytics"] as const,
    overview: () => ["analytics", "overview"] as const,
  },

  playback: {
    all: ["playback"] as const,
    detail: (id: string) => ["playback", "detail", id] as const,
  },
};
