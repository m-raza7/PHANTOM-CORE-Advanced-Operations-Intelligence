import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

// ============================================
// REGISTER GSAP PLUGINS
// ============================================

gsap.registerPlugin(useGSAP);

// ============================================
// GLOBAL GSAP CONFIGURATION
// ============================================

gsap.config({
  nullTargetWarn: false,
});

gsap.defaults({
  duration: 0.5,
  ease: "power3.out",
});

// ============================================
// REUSABLE ANIMATION HELPERS
// ============================================

export const gsapAnimations = {
  // Fade and move upward
  fadeUp(target: gsap.TweenTarget, duration = 0.6) {
    return gsap.fromTo(
      target,
      {
        opacity: 0,
        y: 25,
      },
      {
        opacity: 1,
        y: 0,
        duration,
        ease: "power3.out",
      },
    );
  },

  // Fade and move downward
  fadeDown(target: gsap.TweenTarget, duration = 0.6) {
    return gsap.fromTo(
      target,
      {
        opacity: 0,
        y: -20,
      },
      {
        opacity: 1,
        y: 0,
        duration,
        ease: "power3.out",
      },
    );
  },

  // Scale entrance
  scaleIn(target: gsap.TweenTarget, duration = 0.5) {
    return gsap.fromTo(
      target,
      {
        opacity: 0,
        scale: 0.85,
      },
      {
        opacity: 1,
        scale: 1,
        duration,
        ease: "back.out(1.5)",
      },
    );
  },

  // Sequential element entrance
  staggerIn(target: gsap.TweenTarget, duration = 0.5, stagger = 0.08) {
    return gsap.fromTo(
      target,
      {
        opacity: 0,
        y: 20,
      },
      {
        opacity: 1,
        y: 0,
        duration,
        stagger,
        ease: "power3.out",
      },
    );
  },
};

// ============================================
// REUSABLE TIMELINE
// ============================================

export function createTimeline(options: gsap.TimelineVars = {}) {
  return gsap.timeline({
    defaults: {
      duration: 0.5,
      ease: "power3.out",
    },
    ...options,
  });
}

// ============================================
// GLOBAL ANIMATION CLEANUP
// ============================================

export function killAnimations(target?: gsap.TweenTarget) {
  if (target) {
    gsap.killTweensOf(target);
  } else {
    gsap.globalTimeline.clear();
  }
}

// ============================================
// EXPORT GSAP
// ============================================

export { gsap, useGSAP };
