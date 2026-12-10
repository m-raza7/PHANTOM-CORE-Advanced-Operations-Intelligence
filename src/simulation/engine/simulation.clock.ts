// ============================================
// TYPES
// ============================================

export type SimulationClockStatus = "STOPPED" | "RUNNING" | "PAUSED";

export type SimulationSpeed = 0.25 | 0.5 | 1 | 2 | 4 | 8;

export interface SimulationClockState {
  status: SimulationClockStatus;
  elapsedTime: number;
  deltaTime: number;
  realDeltaTime: number;
  speedMultiplier: SimulationSpeed;
  tick: number;
  startedAt: number | null;
  lastTickAt: number | null;
  totalRuntime: number;
}

export interface SimulationTick {
  tick: number;
  timestamp: number;
  elapsedTime: number;
  deltaTime: number;
  realDeltaTime: number;
  speedMultiplier: SimulationSpeed;
}

export interface SimulationClockConfig {
  tickRate: number;
  maximumDeltaTime: number;
  defaultSpeed: SimulationSpeed;
  autoStart: boolean;
}

export type SimulationClockListener = (tick: SimulationTick) => void;

export type SimulationClockStateListener = (
  state: SimulationClockState,
) => void;

export type SimulationClockEvent =
  | "STARTED"
  | "PAUSED"
  | "RESUMED"
  | "STOPPED"
  | "RESET"
  | "SPEED_CHANGED"
  | "TICK";

export type SimulationClockEventListener = (
  event: SimulationClockEvent,
  state: SimulationClockState,
) => void;

// ============================================
// CONFIGURATION
// ============================================

export const SIMULATION_CLOCK_CONFIG: SimulationClockConfig = {
  tickRate: 1000 / 30,
  maximumDeltaTime: 0.25,
  defaultSpeed: 1,
  autoStart: false,
};

const AVAILABLE_SPEEDS: SimulationSpeed[] = [0.25, 0.5, 1, 2, 4, 8];

// ============================================
// INITIAL STATE
// ============================================

function createInitialState(): SimulationClockState {
  return {
    status: "STOPPED",
    elapsedTime: 0,
    deltaTime: 0,
    realDeltaTime: 0,
    speedMultiplier: SIMULATION_CLOCK_CONFIG.defaultSpeed,
    tick: 0,
    startedAt: null,
    lastTickAt: null,
    totalRuntime: 0,
  };
}

// ============================================
// SIMULATION CLOCK CLASS
// ============================================

export class SimulationClock {
  private state: SimulationClockState = createInitialState();

  private intervalId: ReturnType<typeof setInterval> | null = null;

  private animationFrameId: number | null = null;

  private lastFrameTime = 0;

  private accumulator = 0;

  private readonly tickListeners = new Set<SimulationClockListener>();

  private readonly stateListeners = new Set<SimulationClockStateListener>();

  private readonly eventListeners = new Set<SimulationClockEventListener>();

  private readonly config: SimulationClockConfig;

  private useAnimationFrame = false;

  constructor(config: Partial<SimulationClockConfig> = {}) {
    this.config = {
      ...SIMULATION_CLOCK_CONFIG,
      ...config,
    };

    if (!Number.isFinite(this.config.tickRate) || this.config.tickRate <= 0) {
      throw new Error("Simulation clock tickRate must be greater than zero.");
    }

    if (
      !Number.isFinite(this.config.maximumDeltaTime) ||
      this.config.maximumDeltaTime <= 0
    ) {
      throw new Error(
        "Simulation clock maximumDeltaTime must be greater than zero.",
      );
    }

    if (!AVAILABLE_SPEEDS.includes(this.config.defaultSpeed)) {
      throw new Error("Invalid default simulation speed.");
    }

    if (this.config.autoStart) {
      this.start();
    }
  }

  // ==========================================
  // STATE
  // ==========================================

  getState(): SimulationClockState {
    return { ...this.state };
  }

  getStatus(): SimulationClockStatus {
    return this.state.status;
  }

  isRunning(): boolean {
    return this.state.status === "RUNNING";
  }

  isPaused(): boolean {
    return this.state.status === "PAUSED";
  }

  getElapsedTime(): number {
    return this.state.elapsedTime;
  }

  getSpeed(): SimulationSpeed {
    return this.state.speedMultiplier;
  }

  getTick(): number {
    return this.state.tick;
  }

  // ==========================================
  // STATE UPDATE
  // ==========================================

  private updateState(updates: Partial<SimulationClockState>): void {
    this.state = {
      ...this.state,
      ...updates,
    };

    this.notifyStateListeners();
  }

  private notifyStateListeners(): void {
    const snapshot = this.getState();

    this.stateListeners.forEach((listener) => {
      try {
        listener(snapshot);
      } catch (error) {
        console.error("Simulation clock state listener error:", error);
      }
    });
  }

  private emitEvent(event: SimulationClockEvent): void {
    const snapshot = this.getState();

    this.eventListeners.forEach((listener) => {
      try {
        listener(event, snapshot);
      } catch (error) {
        console.error("Simulation clock event listener error:", error);
      }
    });
  }

  // ==========================================
  // START
  // ==========================================

  start(): void {
    if (this.state.status === "RUNNING") {
      return;
    }

    if (this.state.status === "PAUSED") {
      this.resume();
      return;
    }

    this.clearScheduler();

    const now = this.getCurrentTime();

    this.accumulator = 0;
    this.lastFrameTime = now;

    this.updateState({
      status: "RUNNING",
      startedAt: now,
      lastTickAt: now,
      deltaTime: 0,
      realDeltaTime: 0,
    });

    this.startScheduler();
    this.emitEvent("STARTED");
  }

  // ==========================================
  // PAUSE
  // ==========================================

  pause(): void {
    if (this.state.status !== "RUNNING") {
      return;
    }

    this.clearScheduler();

    this.updateState({
      status: "PAUSED",
      deltaTime: 0,
      realDeltaTime: 0,
    });

    this.emitEvent("PAUSED");
  }

  // ==========================================
  // RESUME
  // ==========================================

  resume(): void {
    if (this.state.status !== "PAUSED") {
      return;
    }

    const now = this.getCurrentTime();

    this.accumulator = 0;
    this.lastFrameTime = now;

    this.updateState({
      status: "RUNNING",
      lastTickAt: now,
      deltaTime: 0,
      realDeltaTime: 0,
    });

    this.startScheduler();
    this.emitEvent("RESUMED");
  }

  // ==========================================
  // STOP
  // ==========================================

  stop(): void {
    if (this.state.status === "STOPPED") {
      return;
    }

    this.clearScheduler();

    this.accumulator = 0;

    this.updateState({
      status: "STOPPED",
      deltaTime: 0,
      realDeltaTime: 0,
      lastTickAt: null,
    });

    this.emitEvent("STOPPED");
  }

  // ==========================================
  // RESET
  // ==========================================

  reset(): void {
    this.clearScheduler();

    this.accumulator = 0;
    this.lastFrameTime = 0;

    this.state = createInitialState();

    this.notifyStateListeners();
    this.emitEvent("RESET");
  }

  // ==========================================
  // SPEED CONTROL
  // ==========================================

  setSpeed(speed: SimulationSpeed): void {
    if (!AVAILABLE_SPEEDS.includes(speed)) {
      throw new Error(`Unsupported simulation speed: ${speed}`);
    }

    if (this.state.speedMultiplier === speed) {
      return;
    }

    this.updateState({
      speedMultiplier: speed,
    });

    this.emitEvent("SPEED_CHANGED");
  }

  increaseSpeed(): SimulationSpeed {
    const index = AVAILABLE_SPEEDS.indexOf(this.state.speedMultiplier);

    const nextIndex = Math.min(index + 1, AVAILABLE_SPEEDS.length - 1);

    const speed = AVAILABLE_SPEEDS[nextIndex];

    this.setSpeed(speed);

    return speed;
  }

  decreaseSpeed(): SimulationSpeed {
    const index = AVAILABLE_SPEEDS.indexOf(this.state.speedMultiplier);

    const nextIndex = Math.max(index - 1, 0);

    const speed = AVAILABLE_SPEEDS[nextIndex];

    this.setSpeed(speed);

    return speed;
  }

  // ==========================================
  // SCHEDULER
  // ==========================================

  private startScheduler(): void {
    this.clearScheduler();

    if (this.useAnimationFrame) {
      this.startAnimationFrameLoop();
      return;
    }

    this.intervalId = setInterval(
      () => this.processFrame(),
      this.config.tickRate,
    );
  }

  private startAnimationFrameLoop(): void {
    const loop = (timestamp: number) => {
      if (!this.isRunning()) {
        this.animationFrameId = null;
        return;
      }

      this.processFrame(timestamp);

      if (this.isRunning()) {
        this.animationFrameId = requestAnimationFrame(loop);
      }
    };

    this.animationFrameId = requestAnimationFrame(loop);
  }

  private clearScheduler(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    if (this.animationFrameId !== null) {
      if (typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(this.animationFrameId);
      }

      this.animationFrameId = null;
    }
  }

  // ==========================================
  // FRAME PROCESSING
  // ==========================================

  private processFrame(timestamp?: number): void {
    if (!this.isRunning()) {
      return;
    }

    const now = timestamp ?? this.getCurrentTime();

    if (this.lastFrameTime === 0) {
      this.lastFrameTime = now;
      return;
    }

    const rawDeltaTime = (now - this.lastFrameTime) / 1000;

    this.lastFrameTime = now;

    const realDeltaTime = Math.min(
      Math.max(rawDeltaTime, 0),
      this.config.maximumDeltaTime,
    );

    if (realDeltaTime <= 0) {
      return;
    }

    this.accumulator += realDeltaTime;

    const fixedStep = this.config.tickRate / 1000;

    while (this.accumulator >= fixedStep) {
      if (!this.isRunning()) {
        break;
      }

      this.accumulator -= fixedStep;

      this.executeTick(fixedStep, now);
    }
  }

  // ==========================================
  // EXECUTE SIMULATION TICK
  // ==========================================

  private executeTick(realDeltaTime: number, timestamp: number): void {
    const speedMultiplier = this.state.speedMultiplier;

    const deltaTime = realDeltaTime * speedMultiplier;

    const elapsedTime = this.state.elapsedTime + deltaTime;

    const tick = this.state.tick + 1;

    const simulationTick: SimulationTick = {
      tick,
      timestamp,
      elapsedTime,
      deltaTime,
      realDeltaTime,
      speedMultiplier,
    };

    this.updateState({
      tick,
      elapsedTime,
      deltaTime,
      realDeltaTime,
      lastTickAt: timestamp,
      totalRuntime: this.state.totalRuntime + realDeltaTime,
    });

    this.tickListeners.forEach((listener) => {
      try {
        listener(simulationTick);
      } catch (error) {
        console.error("Simulation tick listener error:", error);
      }
    });

    this.emitEvent("TICK");
  }

  // ==========================================
  // MANUAL TICK
  // ==========================================

  /**
   * Executes one simulation tick manually.
   * Useful for deterministic tests and controlled stepping.
   * Manual ticks are allowed only while stopped or paused.
   */
  step(deltaTime = this.config.tickRate / 1000): void {
    if (this.state.status === "RUNNING") {
      throw new Error(
        "Cannot manually step while the simulation clock is running.",
      );
    }

    if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
      throw new Error("Manual tick deltaTime must be greater than zero.");
    }

    const realDeltaTime = Math.min(deltaTime, this.config.maximumDeltaTime);

    this.executeTick(realDeltaTime, this.getCurrentTime());
  }

  // ==========================================
  // LISTENERS
  // ==========================================

  onTick(listener: SimulationClockListener): () => void {
    this.tickListeners.add(listener);

    return () => {
      this.tickListeners.delete(listener);
    };
  }

  onStateChange(listener: SimulationClockStateListener): () => void {
    this.stateListeners.add(listener);

    return () => {
      this.stateListeners.delete(listener);
    };
  }

  onEvent(listener: SimulationClockEventListener): () => void {
    this.eventListeners.add(listener);

    return () => {
      this.eventListeners.delete(listener);
    };
  }

  // ==========================================
  // TIME UTILITIES
  // ==========================================

  private getCurrentTime(): number {
    if (
      typeof performance !== "undefined" &&
      typeof performance.now === "function"
    ) {
      return performance.now();
    }

    return Date.now();
  }

  getFormattedElapsedTime(): string {
    const totalSeconds = Math.floor(this.state.elapsedTime);

    const hours = Math.floor(totalSeconds / 3600);

    const minutes = Math.floor((totalSeconds % 3600) / 60);

    const seconds = totalSeconds % 60;

    return [
      hours.toString().padStart(2, "0"),
      minutes.toString().padStart(2, "0"),
      seconds.toString().padStart(2, "0"),
    ].join(":");
  }

  // ==========================================
  // RENDER MODE
  // ==========================================

  /**
   * Enable requestAnimationFrame scheduling.
   * Call before starting the clock.
   */
  setAnimationFrameMode(enabled: boolean): void {
    if (this.isRunning()) {
      throw new Error(
        "Change scheduler mode only while the clock is stopped or paused.",
      );
    }

    this.useAnimationFrame = enabled;
  }

  // ==========================================
  // CLEANUP
  // ==========================================

  destroy(): void {
    this.clearScheduler();

    this.tickListeners.clear();
    this.stateListeners.clear();
    this.eventListeners.clear();

    this.accumulator = 0;

    this.state = createInitialState();
  }
}

// ============================================
// SHARED CLOCK INSTANCE
// ============================================

export const simulationClock = new SimulationClock();

// ============================================
// CONVENIENCE HELPERS
// ============================================

export const simulationClockActions = {
  start: () => simulationClock.start(),

  pause: () => simulationClock.pause(),

  resume: () => simulationClock.resume(),

  stop: () => simulationClock.stop(),

  reset: () => simulationClock.reset(),

  setSpeed: (speed: SimulationSpeed) => simulationClock.setSpeed(speed),

  increaseSpeed: () => simulationClock.increaseSpeed(),

  decreaseSpeed: () => simulationClock.decreaseSpeed(),

  getState: () => simulationClock.getState(),

  getElapsedTime: () => simulationClock.getElapsedTime(),

  getFormattedElapsedTime: () => simulationClock.getFormattedElapsedTime(),

  isRunning: () => simulationClock.isRunning(),

  isPaused: () => simulationClock.isPaused(),

  step: (deltaTime?: number) => simulationClock.step(deltaTime),
};
