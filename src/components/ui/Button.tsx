import { motion, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";

// ============================================
// BUTTON TYPES
// ============================================

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
type ButtonSize = "xs" | "sm" | "md" | "lg";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  block?: boolean;
}

// ============================================
// BUTTON COMPONENT
// ============================================

export default function Button({
  children,
  variant = "secondary",
  size = "md",
  loading = false,
  block = false,
  disabled,
  className = "",
  ...props
}: ButtonProps) {
  // ============================================
  // VARIANT STYLES
  // ============================================

  const variantStyles: Record<ButtonVariant, string> = {
    primary: "border-core-cyan bg-core-cyan text-core-bg hover:bg-cyan-300",

    secondary:
      "border-core-border bg-core-panel-light text-slate-200 hover:border-core-cyan/50 hover:text-core-cyan",

    danger:
      "border-core-red/40 bg-core-red/10 text-core-red hover:bg-core-red/20",

    ghost:
      "border-transparent bg-transparent text-slate-400 hover:bg-core-panel-light hover:text-white",
  };

  // ============================================
  // SIZE STYLES
  // ============================================

  const sizeStyles: Record<ButtonSize, string> = {
    xs: "px-2 py-1 text-[10px] rounded-md",
    sm: "px-3 py-1.5 text-[11px] rounded-md",
    md: "px-4 py-2.5 text-xs rounded-lg",
    lg: "px-5 py-3 text-sm rounded-lg",
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <motion.button
      whileHover={disabled || loading ? undefined : { scale: 1.025 }}
      whileTap={disabled || loading ? undefined : { scale: 0.97 }}
      transition={{
        duration: 0.15,
        ease: "easeOut",
      }}
      disabled={disabled || loading}
      className={`
        inline-flex
        items-center
        justify-center
        gap-2
        border
        font-semibold
        transition-colors
        disabled:cursor-not-allowed
        disabled:opacity-50
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${block ? "w-full" : ""}
        ${className}
      `}
      {...props}
    >
      {loading ? "PROCESSING..." : children}
    </motion.button>
  );
}
