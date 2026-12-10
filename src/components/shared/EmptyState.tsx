import { motion } from "motion/react";
import {
  Activity,
  AlertCircle,
  Database,
  Inbox,
  LoaderCircle,
  RefreshCw,
  WifiOff,
} from "lucide-react";

import type { ReactNode } from "react";

import Button from "../ui/Button";

// ============================================
// TYPES
// ============================================

type EmptyStateVariant = "empty" | "loading" | "error" | "offline";

interface EmptyStateProps {
  title?: string;
  description?: string;

  variant?: EmptyStateVariant;

  icon?: ReactNode;

  actionLabel?: string;
  onAction?: () => void;

  secondaryLabel?: string;
  onSecondaryAction?: () => void;

  loadingText?: string;

  className?: string;
}

// ============================================
// VARIANT CONFIGURATION
// ============================================

const variantConfig = {
  empty: {
    icon: Inbox,
    color: "text-core-cyan",
    background: "bg-core-cyan/10",
    border: "border-core-cyan/20",
    defaultTitle: "No Data Available",
    defaultDescription:
      "There is currently no information available in this section.",
  },

  loading: {
    icon: LoaderCircle,
    color: "text-core-cyan",
    background: "bg-core-cyan/10",
    border: "border-core-cyan/20",
    defaultTitle: "Loading Data",
    defaultDescription: "Please wait while the system retrieves information.",
  },

  error: {
    icon: AlertCircle,
    color: "text-core-red",
    background: "bg-core-red/10",
    border: "border-core-red/20",
    defaultTitle: "Something Went Wrong",
    defaultDescription:
      "The system encountered an error while processing your request.",
  },

  offline: {
    icon: WifiOff,
    color: "text-core-amber",
    background: "bg-core-amber/10",
    border: "border-core-amber/20",
    defaultTitle: "Connection Unavailable",
    defaultDescription:
      "The system is currently unable to establish a connection.",
  },
};

// ============================================
// EMPTY STATE COMPONENT
// ============================================

export default function EmptyState({
  title,
  description,

  variant = "empty",

  icon,

  actionLabel,
  onAction,

  secondaryLabel,
  onSecondaryAction,

  loadingText = "ESTABLISHING CONNECTION",

  className = "",
}: EmptyStateProps) {
  const config = variantConfig[variant];

  const Icon = config.icon;

  const isLoading = variant === "loading";

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 15,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.4,
        ease: "easeOut",
      }}
      className={`
        relative flex min-h-[300px]
        flex-col items-center justify-center
        overflow-hidden rounded-xl
        border border-core-border
        bg-core-panel px-5 py-10
        text-center
        ${className}
      `}
    >
      {/* BACKGROUND DECORATION */}

      <div className="pointer-events-none absolute -top-20 h-48 w-48 rounded-full bg-core-cyan/[0.04] blur-3xl" />

      {/* ICON */}

      <motion.div
        animate={isLoading ? { rotate: 360 } : { scale: [1, 1.04, 1] }}
        transition={
          isLoading
            ? {
                duration: 2,
                repeat: Infinity,
                ease: "linear",
              }
            : {
                duration: 2.5,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
        className={`
          relative z-10 flex h-16 w-16
          items-center justify-center
          rounded-2xl border
          ${config.background}
          ${config.border}
        `}
      >
        {icon ?? <Icon size={29} className={config.color} />}
      </motion.div>

      {/* STATUS LABEL */}

      <div className="mt-6 flex items-center gap-2">
        <span
          className={`h-1.5 w-1.5 rounded-full ${isLoading ? "animate-pulse bg-core-cyan" : variant === "error" ? "bg-core-red" : variant === "offline" ? "bg-core-amber" : "bg-slate-500"}`}
        />

        <span
          className={`font-mono text-[9px] font-semibold tracking-[0.2em] ${config.color}`}
        >
          {isLoading
            ? loadingText
            : variant === "error"
              ? "SYSTEM ERROR"
              : variant === "offline"
                ? "CONNECTION STATUS"
                : "SYSTEM INFORMATION"}
        </span>
      </div>

      {/* TITLE */}

      <h3 className="mt-3 text-lg font-bold text-white">
        {title ?? config.defaultTitle}
      </h3>

      {/* DESCRIPTION */}

      <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400">
        {description ?? config.defaultDescription}
      </p>

      {/* ACTION BUTTONS */}

      {(actionLabel || secondaryLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <Button
              variant={variant === "error" ? "danger" : "primary"}
              onClick={onAction}
              disabled={isLoading}
            >
              {variant === "error" ? (
                <RefreshCw size={14} />
              ) : (
                <Activity size={14} />
              )}

              {actionLabel}
            </Button>
          )}

          {secondaryLabel && onSecondaryAction && (
            <Button
              variant="secondary"
              onClick={onSecondaryAction}
              disabled={isLoading}
            >
              {secondaryLabel}
            </Button>
          )}
        </div>
      )}

      {/* BOTTOM SYSTEM INDICATOR */}

      <div className="absolute bottom-4 flex items-center gap-2 text-[8px] tracking-[0.16em] text-slate-600">
        <Database size={11} />
        PHANTOM CORE / DATA SYSTEM
      </div>
    </motion.div>
  );
}
