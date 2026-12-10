import {
  useCallback,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Grip, Maximize2 } from "lucide-react";

interface FloatingMapWidgetProps {
  children: ReactNode;
  initialWidth?: number;
}

interface WidgetPosition {
  x: number;
  y: number;
  width: number;
}

interface Interaction {
  mode: "drag" | "resize";
  pointerId: number;
  startX: number;
  startY: number;
  startPosition: WidgetPosition;
}

export default function FloatingMapWidget({
  children,
  initialWidth = 280,
}: FloatingMapWidgetProps) {
  const widgetRef = useRef<HTMLDivElement>(null);
  const interactionRef = useRef<Interaction | null>(null);

  const [position, setPosition] = useState<WidgetPosition | null>(null);
  const [isInteracting, setIsInteracting] = useState(false);

  const getCurrentPosition = useCallback((): WidgetPosition | null => {
    const widget = widgetRef.current;
    const parent = widget?.parentElement;

    if (!widget || !parent) return null;

    const widgetRect = widget.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();

    return {
      x: widgetRect.left - parentRect.left,
      y: widgetRect.top - parentRect.top,
      width: widgetRect.width,
    };
  }, []);

  const startInteraction = (
    event: ReactPointerEvent<HTMLButtonElement>,
    mode: Interaction["mode"],
  ) => {
    if (event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();

    const current = getCurrentPosition();
    if (!current) return;

    interactionRef.current = {
      mode,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPosition: position ?? current,
    };

    setPosition(current);
    setIsInteracting(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const interaction = interactionRef.current;
    const parent = widgetRef.current?.parentElement;

    if (!interaction || interaction.pointerId !== event.pointerId || !parent) {
      return;
    }

    const bounds = parent.getBoundingClientRect();
    const deltaX = event.clientX - interaction.startX;
    const deltaY = event.clientY - interaction.startY;
    const start = interaction.startPosition;

    if (interaction.mode === "drag") {
      const x = Math.max(
        0,
        Math.min(start.x + deltaX, bounds.width - start.width),
      );

      const y = Math.max(0, Math.min(start.y + deltaY, bounds.height - 60));

      setPosition({ x, y, width: start.width });
    }

    if (interaction.mode === "resize") {
      const width = Math.max(
        250,
        Math.min(start.width + deltaX, Math.min(420, bounds.width - start.x)),
      );

      setPosition({ ...start, width });
    }
  };

  const finishInteraction = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (interactionRef.current?.pointerId !== event.pointerId) return;

    interactionRef.current = null;
    setIsInteracting(false);
  };

  return (
    <div
      ref={widgetRef}
      onPointerMove={handlePointerMove}
      onPointerUp={finishInteraction}
      onPointerCancel={finishInteraction}
      className={`absolute z-[1000] ${isInteracting ? "select-none" : ""}`}
      style={{
        width: `min(${position?.width ?? initialWidth}px, calc(100% - 24px))`,
        left: position ? position.x : "auto",
        top: position ? position.y : 12,
        right: position ? "auto" : 12,
        bottom: "auto",
      }}
    >
      {/* DRAG HANDLE */}
      <div className="mb-1 flex h-7 items-center rounded-lg border border-[#294553] bg-[#091923]/95 px-2.5 shadow-lg backdrop-blur-xl">
        <button
          type="button"
          onPointerDown={(event) => startInteraction(event, "drag")}
          className="flex min-w-0 flex-1 cursor-grab items-center gap-2 text-left active:cursor-grabbing"
          aria-label="Drag location widget"
          title="Drag to move"
        >
          <Grip size={14} className="shrink-0 text-cyan-400" />

          <span className="text-[8px] font-bold tracking-[0.16em] text-slate-400">
            FLOATING LOCATION CONTROL
          </span>

          <span className="ml-auto text-[7px] tracking-wider text-slate-600">
            MOVE
          </span>
        </button>
      </div>

      {/* CITY SELECTOR */}
      {children}

      {/* RESIZE HANDLE */}
      <button
        type="button"
        onPointerDown={(event) => startInteraction(event, "resize")}
        aria-label="Resize location widget"
        title="Drag to resize"
        className="absolute -bottom-1 -right-1 z-[1001] flex h-6 w-6 cursor-nwse-resize items-center justify-center rounded-md border border-cyan-400/40 bg-[#091923] text-cyan-400 shadow-lg hover:bg-cyan-400/10"
      >
        <Maximize2 size={11} />
      </button>
    </div>
  );
}
