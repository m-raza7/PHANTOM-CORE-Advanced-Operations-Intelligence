import { motion, type HTMLMotionProps } from "motion/react";

interface CardProps extends HTMLMotionProps<"div"> {
  animated?: boolean;
}

export default function Card({
  children,
  animated = true,
  className = "",
  ...props
}: CardProps) {
  return (
    <motion.div
      whileHover={
        animated
          ? {
              borderColor: "rgba(0,217,245,0.35)",
              transition: { duration: 0.2 },
            }
          : undefined
      }
      transition={{
        duration: 0.2,
        ease: "easeOut",
      }}
      className={`
        rounded-xl
        border
        border-core-border
        bg-core-panel
        p-4
        ${className}
      `}
      {...props}
    >
      {children}
    </motion.div>
  );
}
