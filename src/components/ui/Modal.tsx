import { AnimatePresence, motion } from "motion/react";

import { X, AlertTriangle, Info, ShieldAlert } from "lucide-react";

import { useEffect, useId, type ReactNode } from "react";

// ============================================
// TYPES
// ============================================

type ModalSize = "sm" | "md" | "lg" | "xl" | "full";

type ModalVariant = "default" | "info" | "warning" | "danger";

interface ModalProps {
  isOpen: boolean;

  onClose: () => void;

  title?: string;
  description?: string;

  children: ReactNode;

  footer?: ReactNode;

  size?: ModalSize;

  variant?: ModalVariant;

  showCloseButton?: boolean;

  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;

  className?: string;
}

// ============================================
// SIZE CONFIGURATION
// ============================================

const sizeStyles: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
  full: "max-w-6xl",
};

// ============================================
// VARIANT CONFIGURATION
// ============================================

const variantStyles = {
  default: {
    icon: Info,
    color: "text-core-cyan",
    background: "bg-core-cyan/10",
    border: "border-core-cyan/20",
  },

  info: {
    icon: Info,
    color: "text-core-cyan",
    background: "bg-core-cyan/10",
    border: "border-core-cyan/20",
  },

  warning: {
    icon: AlertTriangle,
    color: "text-core-amber",
    background: "bg-core-amber/10",
    border: "border-core-amber/20",
  },

  danger: {
    icon: ShieldAlert,
    color: "text-core-red",
    background: "bg-core-red/10",
    border: "border-core-red/20",
  },
};

// ============================================
// MODAL COMPONENT
// ============================================

export default function Modal({
  isOpen,
  onClose,

  title,
  description,

  children,
  footer,

  size = "md",
  variant = "default",

  showCloseButton = true,

  closeOnBackdrop = true,
  closeOnEscape = true,

  className = "",
}: ModalProps) {
  const generatedId = useId();

  const titleId = `${generatedId}-title`;
  const descriptionId = `${generatedId}-description`;

  const config = variantStyles[variant];

  const Icon = config.icon;

  // ==========================================
  // ESCAPE KEY AND BODY SCROLL
  // ==========================================

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (closeOnEscape && event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;

      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeOnEscape, onClose]);

  // ==========================================
  // BACKDROP CLICK
  // ==========================================

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (closeOnBackdrop && event.target === event.currentTarget) {
      onClose();
    }
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={handleBackdropClick}
          className="
            fixed inset-0 z-[100]
            flex items-center justify-center
            overflow-y-auto
            bg-black/70
            p-4
            backdrop-blur-md
          "
        >
          {/* MODAL PANEL */}

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-describedby={description ? descriptionId : undefined}
            initial={{
              opacity: 0,
              scale: 0.94,
              y: 20,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              scale: 0.96,
              y: 12,
            }}
            transition={{
              duration: 0.25,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`
              relative flex max-h-[90vh] w-full
              flex-col overflow-hidden
              rounded-xl border border-core-border
              bg-core-panel shadow-2xl
              ${sizeStyles[size]}
              ${className}
            `}
          >
            {/* HEADER */}

            {(title || showCloseButton) && (
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-core-border bg-core-panel-light/40 px-5 py-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={`
                      flex h-10 w-10 shrink-0
                      items-center justify-center
                      rounded-lg border
                      ${config.background}
                      ${config.border}
                    `}
                  >
                    <Icon size={19} className={config.color} />
                  </div>

                  <div className="min-w-0">
                    {title && (
                      <h2
                        id={titleId}
                        className="text-base font-bold text-white"
                      >
                        {title}
                      </h2>
                    )}

                    {description && (
                      <p
                        id={descriptionId}
                        className="mt-1 text-xs leading-relaxed text-slate-400"
                      >
                        {description}
                      </p>
                    )}
                  </div>
                </div>

                {showCloseButton && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="
                      flex h-8 w-8 shrink-0
                      items-center justify-center
                      rounded-lg text-slate-400
                      transition-colors
                      hover:bg-core-red/10
                      hover:text-core-red
                    "
                  >
                    <X size={17} />
                  </button>
                )}
              </div>
            )}

            {/* BODY */}

            <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>

            {/* FOOTER */}

            {footer && (
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-core-border bg-core-panel-light/30 px-5 py-4">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
