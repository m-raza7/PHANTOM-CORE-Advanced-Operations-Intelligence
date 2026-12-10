import { useState } from "react";
import { NavLink } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  navigationItems,
  systemNavigation,
} from "../../config/navigation.config";

import { APP_CONFIG } from "../../config/app.config";

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 258 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="relative z-30 flex h-screen shrink-0 flex-col border-r border-core-border bg-core-panel"
    >
      {/* BRAND */}
      <div
        className={`flex h-[76px] shrink-0 items-center border-b border-core-border ${
          collapsed ? "justify-center px-2" : "gap-3 px-4"
        }`}
      >
        {/* PHANTOM CORE LOGO */}
        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-core-cyan/30 bg-core-cyan/5 shadow-[0_0_15px_rgba(0,217,245,0.12)]">
          <img
            src="/apple-touch-icon.png"
            alt="PHANTOM CORE Logo"
            className="h-full w-full object-cover"
          />
        </div>

        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
              className="min-w-0"
            >
              <h1 className="whitespace-nowrap text-sm font-extrabold tracking-[0.12em]">
                {APP_CONFIG.name}
              </h1>

              <p className="mt-1 whitespace-nowrap text-[8px] tracking-[0.12em] text-core-cyan">
                ADVANCED OPERATIONS INTELLIGENCE
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* COLLAPSE BUTTON */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="absolute -right-3 top-20 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-core-border bg-core-panel text-slate-400 transition-colors hover:text-core-cyan"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* MAIN NAVIGATION */}
      <div className="flex-1 overflow-y-auto px-3 py-7">
        {!collapsed && (
          <p className="mb-4 px-2 text-[9px] font-bold tracking-[0.2em] text-slate-500">
            COMMAND MODULES
          </p>
        )}

        <nav className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group relative flex h-11 items-center gap-3 overflow-hidden rounded-lg border px-3 transition-all duration-200 ${
                    isActive
                      ? "border-core-cyan/30 bg-core-cyan/10 text-core-cyan core-glow"
                      : "border-transparent text-slate-400 hover:border-core-border hover:bg-core-panel-light hover:text-white"
                  } ${collapsed ? "justify-center" : ""}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.div
                        layoutId="active-sidebar"
                        className="absolute inset-y-0 left-0 w-[3px] bg-core-cyan"
                      />
                    )}

                    <Icon size={18} className="shrink-0" />

                    {!collapsed && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="truncate text-xs font-medium"
                      >
                        {item.label}
                      </motion.span>
                    )}

                    {!collapsed && isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-core-cyan shadow-[0_0_8px_#00d9f5]" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="my-7 border-t border-core-border" />

        {!collapsed && (
          <p className="mb-4 px-2 text-[9px] font-bold tracking-[0.2em] text-slate-500">
            SYSTEM
          </p>
        )}

        <nav className="space-y-2">
          {systemNavigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex h-11 items-center gap-3 rounded-lg px-3 text-slate-400 transition hover:bg-core-panel-light hover:text-white ${
                    isActive ? "bg-core-cyan/10 text-core-cyan" : ""
                  } ${collapsed ? "justify-center" : ""}`
                }
              >
                <Icon size={18} className="shrink-0" />
                {!collapsed && <span className="text-xs">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* SYSTEM STATUS */}
      <div className="border-t border-core-border p-3">
        <div
          className={`rounded-lg border border-core-green/20 bg-core-green/5 p-3 ${
            collapsed ? "flex justify-center" : ""
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-core-green" />

            {!collapsed && (
              <div>
                <p className="text-[9px] font-bold tracking-wider text-core-green">
                  SIMULATION ACTIVE
                </p>
                <p className="mt-1 text-[9px] text-slate-500">
                  Local virtual environment
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.aside>
  );
}
