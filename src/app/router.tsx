import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router";

import AppShell from "../components/layout/AppShell";

import { Activity, Cpu } from "lucide-react";

// ============================================
// LAZY FEATURE IMPORTS
// ============================================

const OperationsPage = lazy(
  () => import("../features/operations/components/OperationsPage"),
);

// ============================================
// PAGE LOADING FALLBACK
// ============================================

function PageLoadingFallback() {
  return (
    <main className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-core-bg p-6">
      <div className="relative flex w-full max-w-sm flex-col items-center overflow-hidden rounded-2xl border border-core-border bg-core-panel px-8 py-10 shadow-2xl">
        {/* Background glow */}
        <div className="pointer-events-none absolute -top-20 h-40 w-40 rounded-full bg-core-cyan/10 blur-3xl" />

        {/* Animated loader */}
        <div className="relative flex h-20 w-20 items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-core-cyan/10" />

          <div className="absolute inset-1 rounded-full border-2 border-transparent border-t-core-cyan animate-spin" />

          <div className="absolute inset-3 rounded-full border border-core-cyan/20" />

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-core-cyan/10">
            <Cpu size={21} className="text-core-cyan" />
          </div>
        </div>

        {/* Loading information */}
        <div className="relative mt-6 text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-core-green" />

            <span className="font-mono text-[9px] font-bold tracking-[0.25em] text-core-green">
              SYSTEM INITIALIZING
            </span>
          </div>

          <h2 className="mt-3 text-sm font-bold tracking-[0.15em] text-slate-100">
            LOADING MODULE
          </h2>

          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Preparing operational interface and system resources.
          </p>
        </div>

        {/* Loading progress animation */}
        <div className="relative mt-7 h-1 w-full overflow-hidden rounded-full bg-core-border">
          <div className="h-full w-1/3 animate-[loading_1.4s_ease-in-out_infinite] rounded-full bg-core-cyan shadow-[0_0_12px_rgba(0,217,245,0.7)]" />
        </div>

        {/* System status */}
        <div className="mt-5 flex w-full items-center justify-between border-t border-core-border pt-4">
          <div className="flex items-center gap-1.5">
            <Activity size={11} className="text-core-cyan" />

            <span className="font-mono text-[8px] tracking-wider text-slate-500">
              PHANTOM CORE
            </span>
          </div>

          <span className="font-mono text-[8px] tracking-wider text-slate-600">
            PLEASE WAIT
          </span>
        </div>
      </div>
    </main>
  );
}

// ============================================
// ROUTE SUSPENSE WRAPPER
// ============================================

interface LazyPageProps {
  children: React.ReactNode;
}

function LazyPage({ children }: LazyPageProps) {
  return <Suspense fallback={<PageLoadingFallback />}>{children}</Suspense>;
}

// ============================================
// PLACEHOLDER PAGE
// ============================================

interface PlaceholderPageProps {
  title: string;
  description: string;
  module: string;
}

function PlaceholderPage({ title, description, module }: PlaceholderPageProps) {
  return (
    <main className="min-h-full p-5 md:p-8">
      {/* Module identity */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] tracking-[0.25em] text-core-cyan">
          PHANTOM CORE
        </span>

        <span className="text-[10px] text-slate-600">/</span>

        <span className="font-mono text-[10px] tracking-wider text-slate-500">
          {module}
        </span>
      </div>

      {/* Page heading */}
      <div className="mt-5">
        <h1 className="text-2xl font-bold tracking-wide text-slate-100 md:text-3xl">
          {title}
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
          {description}
        </p>
      </div>

      {/* Development placeholder */}
      <section className="mt-8 overflow-hidden rounded-xl border border-core-border bg-core-panel">
        <div className="flex items-center justify-between border-b border-core-border px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-core-amber" />

            <span className="text-[10px] font-bold tracking-[0.15em] text-slate-300">
              MODULE INITIALIZED
            </span>
          </div>

          <span className="rounded border border-core-amber/20 bg-core-amber/5 px-2 py-1 font-mono text-[9px] text-core-amber">
            IN DEVELOPMENT
          </span>
        </div>

        <div className="flex min-h-[280px] flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-core-cyan/20 bg-core-cyan/5">
            <div className="h-5 w-5 rounded border-2 border-core-cyan/60" />
          </div>

          <h2 className="mt-5 text-sm font-bold tracking-wider text-slate-200">
            {title.toUpperCase()}
          </h2>

          <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-500">
            This module has been registered in the PHANTOM CORE command network.
            Interface development is pending.
          </p>

          <div className="mt-6 flex items-center gap-2 font-mono text-[9px] text-slate-600">
            <span>MODULE</span>
            <span className="text-core-border">/</span>
            <span>{module}</span>
            <span className="text-core-border">/</span>
            <span>WAITING</span>
          </div>
        </div>
      </section>
    </main>
  );
}

// ============================================
// APPLICATION ROUTER
// ============================================

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,

    children: [
      // Default route
      {
        index: true,
        element: <Navigate to="/operations" replace />,
      },

      // Operations center
      {
        path: "operations",
        element: (
          <LazyPage>
            <OperationsPage />
          </LazyPage>
        ),
      },

      // Mission planner
      {
        path: "mission-planner",
        element: (
          <PlaceholderPage
            title="Mission Planner"
            description="Create, configure, and manage virtual flight missions."
            module="MISSION PLANNER"
          />
        ),
      },

      // Fleet management
      {
        path: "fleet",
        element: (
          <PlaceholderPage
            title="Fleet Command"
            description="Monitor virtual aircraft status, telemetry, battery, and fleet availability."
            module="FLEET COMMAND"
          />
        ),
      },

      // Analytics
      {
        path: "analytics",
        element: (
          <PlaceholderPage
            title="Mission Intelligence"
            description="Analyze virtual mission history, flight performance, and fleet statistics."
            module="ANALYTICS"
          />
        ),
      },

      // Mission playback
      {
        path: "playback",
        element: (
          <PlaceholderPage
            title="Mission Playback"
            description="Review and replay recorded virtual mission activity."
            module="PLAYBACK"
          />
        ),
      },

      // Settings
      {
        path: "settings",
        element: (
          <PlaceholderPage
            title="System Settings"
            description="Configure PHANTOM CORE application preferences and simulation settings."
            module="SYSTEM SETTINGS"
          />
        ),
      },

      // Security
      {
        path: "security",
        element: (
          <PlaceholderPage
            title="Security Center"
            description="Manage application security, local access settings, and system diagnostics."
            module="SECURITY CENTER"
          />
        ),
      },

      // Unknown routes
      {
        path: "*",
        element: <Navigate to="/operations" replace />,
      },
    ],
  },
]);
