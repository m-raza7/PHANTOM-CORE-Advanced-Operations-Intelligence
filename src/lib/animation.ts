import type { Variants, Transition } from "motion/react";

// ============================================
// GLOBAL ANIMATION CONFIGURATION
// ============================================

export const ANIMATION_CONFIG = {
  duration: {
    fast: 0.15,
    normal: 0.3,
    slow: 0.5,
    cinematic: 0.8,
  },

  ease: {
    smooth: [0.22, 1, 0.36, 1],
    standard: [0.4, 0, 0.2, 1],
    sharp: [0.4, 0, 1, 1],
  },
} as const;

// ============================================
// PAGE TRANSITIONS
// ============================================

export const pageVariants: Variants = {
  initial: {
    opacity: 0,
    y: 15,
    filter: "blur(4px)",
  },

  animate: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.35,
      ease: ANIMATION_CONFIG.ease.smooth,
    },
  },

  exit: {
    opacity: 0,
    y: -10,
    filter: "blur(3px)",
    transition: {
      duration: 0.2,
      ease: ANIMATION_CONFIG.ease.sharp,
    },
  },
};

// ============================================
// FADE ANIMATIONS
// ============================================

export const fadeIn: Variants = {
  hidden: {
    opacity: 0,
  },

  visible: {
    opacity: 1,
    transition: {
      duration: 0.4,
    },
  },
};

export const fadeUp: Variants = {
  hidden: {
    opacity: 0,
    y: 20,
  },

  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: ANIMATION_CONFIG.ease.smooth,
    },
  },
};

// ============================================
// SCALE ANIMATIONS
// ============================================

export const scaleIn: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.92,
  },

  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.35,
      ease: ANIMATION_CONFIG.ease.smooth,
    },
  },
};

// ============================================
// STAGGER ANIMATIONS
// ============================================

export const staggerContainer: Variants = {
  hidden: {},

  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

export const staggerItem: Variants = {
  hidden: {
    opacity: 0,
    y: 15,
  },

  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.35,
      ease: ANIMATION_CONFIG.ease.smooth,
    },
  },
};

// ============================================
// CARD ANIMATIONS
// ============================================

export const cardHover = {
  rest: {
    y: 0,
    scale: 1,
  },

  hover: {
    y: -4,
    scale: 1.01,
    transition: {
      duration: 0.2,
      ease: ANIMATION_CONFIG.ease.smooth,
    },
  },
};

// ============================================
// BUTTON ANIMATIONS
// ============================================

export const buttonTap = {
  scale: 0.96,
};

export const buttonHover = {
  scale: 1.03,
};

// ============================================
// SIDEBAR ANIMATIONS
// ============================================

export const sidebarVariants: Variants = {
  expanded: {
    width: 258,
    transition: {
      duration: 0.3,
      ease: ANIMATION_CONFIG.ease.smooth,
    },
  },

  collapsed: {
    width: 76,
    transition: {
      duration: 0.3,
      ease: ANIMATION_CONFIG.ease.smooth,
    },
  },
};

// ============================================
// MODAL ANIMATIONS
// ============================================

export const modalVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.94,
    y: 15,
  },

  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: ANIMATION_CONFIG.ease.smooth,
    },
  },

  exit: {
    opacity: 0,
    scale: 0.96,
    y: 10,
    transition: {
      duration: 0.2,
    },
  },
};

// ============================================
// SHARED TRANSITIONS
// ============================================

export const smoothTransition: Transition = {
  duration: 0.3,
  ease: ANIMATION_CONFIG.ease.smooth,
};
