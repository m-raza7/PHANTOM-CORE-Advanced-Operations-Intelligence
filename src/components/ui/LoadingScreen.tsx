import { useRef } from "react";
import { Radio, ShieldCheck } from "lucide-react";
import { gsap, useGSAP } from "../../lib/gsap";

export default function LoadingScreen() {
  const container = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const timeline = gsap.timeline();

      timeline
        .from(".boot-icon", {
          scale: 0.4,
          opacity: 0,
          rotation: -90,
          duration: 0.8,
          ease: "back.out(1.7)",
        })
        .from(".boot-title", {
          opacity: 0,
          y: 15,
          duration: 0.6,
        })
        .from(".boot-subtitle", {
          opacity: 0,
          duration: 0.5,
        })
        .from(".boot-progress", {
          scaleX: 0,
          transformOrigin: "left",
          duration: 1,
          ease: "power2.inOut",
        });
    },
    { scope: container },
  );

  return (
    <div
      ref={container}
      className="core-grid flex min-h-screen flex-col items-center justify-center bg-core-bg"
    >
      <div className="boot-icon mb-7 flex h-20 w-20 items-center justify-center rounded-2xl border border-core-cyan/30 bg-core-cyan/10 core-glow">
        <Radio size={38} className="text-core-cyan" />
      </div>

      <h1 className="boot-title text-3xl font-extrabold tracking-[0.18em] text-white">
        PHANTOM CORE
      </h1>

      <p className="boot-subtitle mt-3 text-[10px] tracking-[0.3em] text-core-cyan">
        ADVANCED OPERATIONS INTELLIGENCE
      </p>

      <div className="mt-10 w-64 overflow-hidden rounded-full bg-core-panel-light">
        <div className="boot-progress h-1 w-full bg-core-cyan shadow-[0_0_15px_#00d9f5]" />
      </div>

      <div className="mt-5 flex items-center gap-2 text-[10px] tracking-wider text-core-green">
        <ShieldCheck size={14} />
        VIRTUAL ENVIRONMENT INITIALIZED
      </div>
    </div>
  );
}
