import { motion } from "motion/react";
import { ChevronRight, Radar } from "lucide-react";
import type { ReactNode } from "react";

// ============================================
// TYPES
// ============================================

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;

  breadcrumbs?: BreadcrumbItem[];

  actions?: ReactNode;
  badge?: ReactNode;

  icon?: ReactNode;
  className?: string;
}

// ============================================
// PAGE HEADER COMPONENT
// ============================================

export default function PageHeader({
  title,
  description,
  eyebrow = "PHANTOM CORE / COMMAND NETWORK",
  breadcrumbs = [],
  actions,
  badge,
  icon,
  className = "",
}: PageHeaderProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`mb-6 space-y-4 ${className}`}
    >
      {/* ================================== */}
      {/* BREADCRUMBS */}
      {/* ================================== */}

      <div className="flex flex-wrap items-center gap-2">
        <Radar size={13} className="text-core-cyan" />

        <span className="font-mono text-[9px] font-semibold tracking-[0.18em] text-core-cyan">
          {eyebrow}
        </span>

        {breadcrumbs.length > 0 && (
          <>
            <ChevronRight size={12} className="text-slate-600" />

            {breadcrumbs.map((item, index) => (
              <div
                key={`${item.label}-${index}`}
                className="flex items-center gap-2"
              >
                {item.href ? (
                  <a
                    href={item.href}
                    className="text-[10px] text-slate-500 transition-colors hover:text-core-cyan"
                  >
                    {item.label}
                  </a>
                ) : (
                  <span className="text-[10px] font-medium text-slate-300">
                    {item.label}
                  </span>
                )}

                {index < breadcrumbs.length - 1 && (
                  <ChevronRight size={11} className="text-slate-600" />
                )}
              </div>
            ))}
          </>
        )}
      </div>

      {/* ================================== */}
      {/* TITLE AND ACTIONS */}
      {/* ================================== */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        {/* TITLE SECTION */}

        <div className="flex min-w-0 items-start gap-3">
          {icon && (
            <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-core-cyan/20 bg-core-cyan/10 text-core-cyan sm:flex">
              {icon}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
                {title}
              </h1>

              {badge && <div>{badge}</div>}
            </div>

            {description && (
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-400 md:text-sm">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* ACTION BUTTONS */}

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>

      {/* ================================== */}
      {/* BOTTOM DIVIDER */}
      {/* ================================== */}

      <div className="h-px w-full bg-gradient-to-r from-core-cyan/30 via-core-border to-transparent" />
    </motion.section>
  );
}
