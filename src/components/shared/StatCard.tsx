import { motion, type HTMLMotionProps } from "motion/react";
import { TrendingUp, TrendingDown, Minus, Activity } from "lucide-react";

import type { ReactNode } from "react";

// ============================================
// TYPES
// ============================================

type StatTrend = "up" | "down" | "neutral";

type StatVariant = "cyan" | "green" | "amber" | "red" | "purple";

interface StatCardProps extends Omit<HTMLMotionProps<"div">, "children"> {
  label: string;
  value: string | number;

  unit?: string;
  icon?: ReactNode;

  trend?: StatTrend;
  change?: string;

  description?: string;

  variant?: StatVariant;

  progress?: number;

  status?: string;

  loading?: boolean;
  animated?: boolean;

  footer?: ReactNode;
}

// ============================================
// COLOR CONFIGURATION
// ============================================

const variantStyles: Record<
  StatVariant,
  {
    icon: string;
    glow: string;
    progress: string;
    text: string;
  }
> = {
  cyan: {
    icon: "bg-core-cyan/10 text-core-cyan border-core-cyan/20",
    glow: "hover:border-core-cyan/40",
    progress: "bg-core-cyan",
    text: "text-core-cyan",
  },

  green: {
    icon: "bg-core-green/10 text-core-green border-core-green/20",
    glow: "hover:border-core-green/40",
    progress: "bg-core-green",
    text: "text-core-green",
  },

  amber: {
    icon: "bg-core-amber/10 text-core-amber border-core-amber/20",
    glow: "hover:border-core-amber/40",
    progress: "bg-core-amber",
    text: "text-core-amber",
  },

  red: {
    icon: "bg-core-red/10 text-core-red border-core-red/20",
    glow: "hover:border-core-red/40",
    progress: "bg-core-red",
    text: "text-core-red",
  },

  purple: {
    icon: "bg-core-purple/10 text-core-purple border-core-purple/20",
    glow: "hover:border-core-purple/40",
    progress: "bg-core-purple",
    text: "text-core-purple",
  },
};

// ============================================
// TREND ICON
// ============================================

function TrendIndicator({
  trend,
  change,
}: {
  trend: StatTrend;
  change: string;
}) {
  const config = {
    up: {
      icon: TrendingUp,
      color: "text-core-green",
    },

    down: {
      icon: TrendingDown,
      color: "text-core-red",
    },

    neutral: {
      icon: Minus,
      color: "text-slate-400",
    },
  };

  const Icon = config[trend].icon;

  return (
    <div className={`flex items-center gap-1 ${config[trend].color}`}>
      <Icon size={13} />

      <span className="text-[10px] font-semibold">{change}</span>
    </div>
  );
}

// ============================================
// LOADING SKELETON
// ============================================

function StatCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-core-border bg-core-panel p-4">
      <div className="flex justify-between">
        <div className="h-3 w-24 rounded bg-core-panel-light" />

        <div className="h-9 w-9 rounded-lg bg-core-panel-light" />
      </div>

      <div className="mt-6 h-8 w-28 rounded bg-core-panel-light" />

      <div className="mt-4 h-2 w-20 rounded bg-core-panel-light" />
    </div>
  );
}

// ============================================
// STAT CARD COMPONENT
// ============================================

export default function StatCard({
  label,
  value,

  unit,
  icon,

  trend,
  change,

  description,

  variant = "cyan",

  progress,

  status,

  loading = false,
  animated = true,

  footer,

  className = "",
  ...props
}: StatCardProps) {
  const colors = variantStyles[variant];

  if (loading) {
    return <StatCardSkeleton />;
  }

  const validProgress =
    typeof progress === "number"
      ? Math.min(100, Math.max(0, progress))
      : undefined;

  return (
    <motion.div
      initial={animated ? { opacity: 0, y: 15 } : false}
      animate={{
        opacity: 1,
        y: 0,
      }}
      whileHover={animated ? { y: -3 } : undefined}
      transition={{
        duration: 0.3,
        ease: "easeOut",
      }}
      className={`
        group relative overflow-hidden
        rounded-xl border border-core-border
        bg-core-panel p-4
        transition-colors duration-300
        ${colors.glow}
        ${className}
      `}
      {...props}
    >
      {/* DECORATIVE GLOW */}

      <div
        className={`pointer-events-none absolute -right-12 -top-12 h-28 w-28 rounded-full opacity-[0.06] blur-3xl ${colors.progress}`}
      />

      {/* HEADER */}

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-semibold tracking-[0.12em] text-slate-400">
            {label}
          </p>

          {status && (
            <p className={`mt-1 text-[9px] font-medium ${colors.text}`}>
              {status}
            </p>
          )}
        </div>

        {icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${colors.icon}`}
          >
            {icon}
          </div>
        )}
      </div>

      {/* METRIC VALUE */}

      <div className="relative mt-5 flex items-baseline gap-1.5">
        <motion.span
          key={String(value)}
          initial={animated ? { opacity: 0.5, y: 5 } : false}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.25,
          }}
          className="font-mono text-2xl font-bold tracking-tight text-white md:text-3xl"
        >
          {value}
        </motion.span>

        {unit && (
          <span className="text-xs font-medium text-slate-500">{unit}</span>
        )}
      </div>

      {/* PROGRESS BAR */}

      {validProgress !== undefined && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[9px] text-slate-500">CAPACITY</span>

            <span className={`font-mono text-[10px] ${colors.text}`}>
              {validProgress}%
            </span>
          </div>

          <div className="h-1.5 overflow-hidden rounded-full bg-core-panel-light">
            <motion.div
              initial={animated ? { width: 0 } : false}
              animate={{
                width: `${validProgress}%`,
              }}
              transition={{
                duration: 0.8,
                ease: "easeOut",
              }}
              className={`h-full rounded-full ${colors.progress}`}
            />
          </div>
        </div>
      )}

      {/* FOOTER */}

      {(trend && change) || description || footer ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-core-border/70 pt-3">
          <div className="flex min-w-0 items-center gap-2">
            {trend && change ? (
              <TrendIndicator trend={trend} change={change} />
            ) : description ? (
              <>
                <Activity size={12} className="shrink-0 text-slate-500" />

                <span className="truncate text-[10px] text-slate-500">
                  {description}
                </span>
              </>
            ) : null}
          </div>

          {footer && <div className="text-[10px] text-slate-400">{footer}</div>}
        </div>
      ) : null}
    </motion.div>
  );
}
