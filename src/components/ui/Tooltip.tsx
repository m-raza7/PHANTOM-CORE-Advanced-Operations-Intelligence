import { useState, useRef, useEffect, type ReactNode } from "react";

import { AnimatePresence, motion } from "motion/react";

// ============================================
// TYPES
// ============================================

type TooltipPosition = "top" | "bottom" | "left" | "right";

interface TooltipProps {
  children: ReactNode;

  content: ReactNode;

  position?: TooltipPosition;

  delay?: number;

  disabled?: boolean;

  className?: string;

  tooltipClassName?: string;
}

// ============================================
// POSITION CONFIGURATION
// ============================================

const positionStyles: Record<TooltipPosition, string> = {
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",

  bottom: "left-1/2 top-full mt-2 -translate-x-1/2",

  left: "right-full top-1/2 mr-2 -translate-y-1/2",

  right: "left-full top-1/2 ml-2 -translate-y-1/2",
};

// ============================================
// ANIMATION CONFIGURATION
// ============================================

const tooltipVariants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
    y: 4,
  },

  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
  },

  exit: {
    opacity: 0,
    scale: 0.96,
    y: 2,
  },
};

// ============================================
// TOOLTIP COMPONENT
// ============================================

export default function Tooltip({
  children,

  content,

  position = "top",

  delay = 300,

  disabled = false,

  className = "",

  tooltipClassName = "",
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);

  const timeoutRef = useRef<number | null>(null);

  // ==========================================
  // CLEAR PENDING TIMEOUT
  // ==========================================

  const clearPendingTimeout = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  // ==========================================
  // SHOW TOOLTIP
  // ==========================================

  const showTooltip = () => {
    if (disabled) return;

    clearPendingTimeout();

    if (delay <= 0) {
      setIsVisible(true);
      return;
    }

    timeoutRef.current = window.setTimeout(() => {
      setIsVisible(true);
      timeoutRef.current = null;
    }, delay);
  };

  // ==========================================
  // HIDE TOOLTIP
  // ==========================================

  const hideTooltip = () => {
    clearPendingTimeout();
    setIsVisible(false);
  };

  // ==========================================
  // CLEANUP
  // ==========================================

  useEffect(() => {
    return () => {
      clearPendingTimeout();
    };
  }, []);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div
      className={`relative inline-flex ${className}`}
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
      onFocus={showTooltip}
      onBlur={hideTooltip}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          hideTooltip();
        }
      }}
    >
      {/* TRIGGER */}

      {children}

      {/* TOOLTIP */}

      <AnimatePresence>
        {isVisible && !disabled && (
          <motion.div
            role="tooltip"
            variants={tooltipVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{
              duration: 0.16,
              ease: "easeOut",
            }}
            className={`
              pointer-events-none absolute z-[120]
              w-max max-w-[240px]
              ${positionStyles[position]}
              ${tooltipClassName}
            `}
          >
            <div
              className="
              rounded-md border border-core-cyan/25
              bg-[#102735] px-3 py-2
              shadow-[0_5px_25px_rgba(0,0,0,0.4)]
            "
            >
              <div className="text-[10px] font-medium leading-relaxed text-slate-100">
                {content}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
