import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AudioLines,
  Bot,
  CircleStop,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  Settings2,
  ShieldAlert,
  Volume2,
  VolumeX,
  Waves,
  X,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import { useSpeechSynthesis } from "../hooks/useSpeechSynthesis";
import { useDroneStore } from "../../../store/drone.store";

import { audioActions, useAudioStore } from "../../../store/audio.store";

// ============================================
// TYPES
// ============================================

type MessageType = "assistant" | "system" | "user" | "warning";

interface AssistantMessage {
  id: number;
  type: MessageType;
  text: string;
  time: string;
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

// ============================================
// CONSTANTS
// ============================================

const MAX_MESSAGES = 40;
const ANNOUNCEMENT_INTERVAL = 30_000;

const INITIAL_MESSAGES: AssistantMessage[] = [
  {
    id: 1,
    type: "system",
    text: "PHANTOM CORE voice subsystem initialized.",
    time: "SYSTEM",
  },
  {
    id: 2,
    type: "assistant",
    text: "Command center is online. Virtual fleet monitoring is ready.",
    time: "SYSTEM",
  },
  {
    id: 3,
    type: "assistant",
    text: "Voice assistant standing by. How can I assist you?",
    time: "SYSTEM",
  },
];

const QUICK_COMMANDS = [
  "System status",
  "Fleet overview",
  "Battery report",
  "Coordinates",
  "Direction report",
  "Altitude report",
  "Speed report",
  "Mission status",
  "System help",
];

// ============================================
// HELPERS
// ============================================

function getTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function getDirection(heading: number): string {
  const directions = [
    "North",
    "North-east",
    "East",
    "South-east",
    "South",
    "South-west",
    "West",
    "North-west",
  ];

  const normalized = ((heading % 360) + 360) % 360;
  return directions[Math.round(normalized / 45) % 8];
}

function getAverageBattery(drones: { battery: number }[]): number {
  if (drones.length === 0) return 0;
  const total = drones.reduce((sum, drone) => sum + drone.battery, 0);
  return total / drones.length;
}

function formatCoordinate(
  value: number,
  positiveDirection: string,
  negativeDirection: string,
): string {
  return `${Math.abs(value).toFixed(5)} degrees ${
    value >= 0 ? positiveDirection : negativeDirection
  }`;
}

// ============================================
// SMALL UI COMPONENTS
// ============================================

interface SettingSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (value: number) => void;
}

function SettingSlider({
  id,
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}: SettingSliderProps) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-[9px] font-bold text-slate-500">
          {label}
        </label>
        <span className="font-mono text-[10px] text-core-cyan">
          {displayValue}
        </span>
      </div>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full cursor-pointer accent-cyan-400"
      />
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function VoiceAssistant() {
  const [messages, setMessages] =
    useState<AssistantMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  // Audio output is intentionally OFF on first load.
  const { enabled: audioEnabled } = useAudioStore();
  const isMuted = !audioEnabled;
  const [autoAnnouncements, setAutoAnnouncements] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const [recognitionError, setRecognitionError] = useState("");

  const messageEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const listeningRef = useRef(false);
  const isMutedRef = useRef(isMuted);
  const responseTimersRef = useRef<number[]>([]);

  const { drones, selectedDroneId, simulationRunning } = useDroneStore();

  const selectedDrone =
    drones.find((drone) => drone.id === selectedDroneId) ?? drones[0] ?? null;

  const activeDrones = drones.filter((drone) => drone.status === "IN FLIGHT");
  const returningDrones = drones.filter(
    (drone) => drone.status === "RETURNING",
  );
  const lowBatteryDrones = drones.filter((drone) => drone.battery < 25);
  const averageBattery = getAverageBattery(drones);

  const speech = useSpeechSynthesis();
  const isSpeaking = speech.speaking;
  const isPaused = speech.paused;
  const speechSupported = speech.supported;

  // useEffect(() => {
  //   isMutedRef.current = isMuted;
  // }, [isMuted]);

  useEffect(() => {
    isMutedRef.current = isMuted;

    if (isMuted) {
      speech.stop();
      setAutoAnnouncements(false);
    }
  }, [isMuted, speech.stop]);

  // The navbar and this panel share one audio setting.
  // Turning audio OFF immediately stops speech and disables auto announcements.
  useEffect(() => {
    if (!audioEnabled) {
      speech.stop();
      setAutoAnnouncements(false);
    }
  }, [audioEnabled, speech.stop]);

  // ==========================================
  // MICROPHONE SPEECH RECOGNITION (STT)
  // ==========================================

  useEffect(() => {
    const speechWindow = window as SpeechRecognitionWindow;
    const Recognition =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setRecognitionSupported(false);
      return;
    }

    setRecognitionSupported(true);

    const recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcripts: string[] = [];

      for (
        let index = event.resultIndex;
        index < event.results.length;
        index += 1
      ) {
        const result = event.results[index];
        if (!result || !result.isFinal) continue;

        const transcript = result[0]?.transcript?.trim();
        if (transcript) transcripts.push(transcript);
      }

      if (transcripts.length > 0) {
        const recognizedText = transcripts.join(" ");
        setInput((previous) =>
          previous.trim()
            ? `${previous.trim()} ${recognizedText}`
            : recognizedText,
        );
      }
    };

    recognition.onerror = (event) => {
      listeningRef.current = false;
      setIsListening(false);

      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        setRecognitionError(
          "Microphone permission was denied. Allow microphone access in your browser.",
        );
      } else if (event.error === "no-speech") {
        setRecognitionError("No speech detected. Please try again.");
      } else if (event.error === "audio-capture") {
        setRecognitionError("No microphone was detected on this device.");
      } else {
        setRecognitionError(`Microphone error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      listeningRef.current = false;
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      listeningRef.current = false;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.abort();
      recognitionRef.current = null;
    };
  }, []);

  const startListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition || listeningRef.current) return;

    setRecognitionError("");

    try {
      listeningRef.current = true;
      setIsListening(true);
      recognition.start();
    } catch {
      listeningRef.current = false;
      setIsListening(false);
      setRecognitionError("Microphone could not start. Please try again.");
    }
  }, []);

  const stopListening = useCallback(() => {
    if (!listeningRef.current) return;
    recognitionRef.current?.stop();
    listeningRef.current = false;
    setIsListening(false);
  }, []);

  // ==========================================
  // MESSAGE MANAGEMENT
  // ==========================================

  const addMessage = useCallback((type: MessageType, text: string) => {
    const message: AssistantMessage = {
      id: Date.now() + Math.random(),
      type,
      text,
      time: getTime(),
    };

    setMessages((previous) => [...previous, message].slice(-MAX_MESSAGES));
  }, []);

  // ==========================================
  // SPEECH OUTPUT (TTS)
  // ==========================================

  // const speakMessage = useCallback(
  //   (text: string) => {
  //     if (isMutedRef.current || !speechSupported || !text.trim()) return;
  //     speech.speak(text);
  //   },
  //   [speechSupported, speech.speak],
  // );

  const speakMessage = useCallback(
    (text: string) => {
      if (!audioEnabled || !speechSupported || !text.trim()) {
        console.warn("Voice output unavailable:", {
          audioEnabled,
          speechSupported,
          text,
        });
        return;
      }

      speech.stop();

      window.setTimeout(() => {
        speech.speak(text);
      }, 100);
    },
    [audioEnabled, speechSupported, speech.speak, speech.stop],
  );

  const addAndSpeak = useCallback(
    (type: MessageType, text: string) => {
      addMessage(type, text);
      speakMessage(text);
    },
    [addMessage, speakMessage],
  );

  // ==========================================
  // AUTO SCROLL
  // ==========================================

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [messages]);

  // ==========================================
  // FLEET REPORT
  // ==========================================

  const buildFleetAnnouncement = useCallback(() => {
    if (drones.length === 0) {
      return (
        "PHANTOM CORE fleet report. " +
        "No virtual aircraft are currently registered."
      );
    }

    const selectedText = selectedDrone
      ? [
          `${selectedDrone.name}, unit ${selectedDrone.id},`,
          `is currently ${selectedDrone.status.toLowerCase()}.`,
          `Battery level ${selectedDrone.battery.toFixed(0)} percent.`,
          `Altitude ${selectedDrone.altitude.toFixed(0)} meters.`,
          `Speed ${selectedDrone.speed.toFixed(1)} meters per second.`,
          `Heading ${getDirection(selectedDrone.heading)}.`,
          `${selectedDrone.heading.toFixed(0)} degrees.`,
        ].join(" ")
      : "No virtual aircraft is currently selected.";

    const batteryText =
      lowBatteryDrones.length > 0
        ? `Warning. ${lowBatteryDrones.length} virtual units have battery levels below 25 percent.`
        : "No virtual units are currently below the low battery threshold.";

    return [
      "PHANTOM CORE fleet update.",
      `${drones.length} virtual units registered.`,
      `${activeDrones.length} units currently in flight.`,
      `${returningDrones.length} units returning to base.`,
      `Average virtual battery level is ${averageBattery.toFixed(0)} percent.`,
      selectedText,
      batteryText,
      simulationRunning
        ? "Simulation engine is running."
        : "Simulation engine is stopped or paused.",
      "End of virtual fleet report.",
    ].join(" ");
  }, [
    drones,
    selectedDrone,
    activeDrones.length,
    returningDrones.length,
    lowBatteryDrones.length,
    averageBattery,
    simulationRunning,
  ]);

  // ==========================================
  // AUTOMATIC ANNOUNCEMENTS
  // ==========================================

  useEffect(() => {
    if (!autoAnnouncements || !speechSupported || isMuted) return;

    const announce = () => {
      // Do not interrupt speech already in progress.
      if (speech.speaking || speech.paused) return;
      addAndSpeak("system", buildFleetAnnouncement());
    };

    const intervalId = window.setInterval(announce, ANNOUNCEMENT_INTERVAL);

    return () => window.clearInterval(intervalId);
  }, [
    autoAnnouncements,
    speechSupported,
    isMuted,
    speech.speaking,
    speech.paused,
    buildFleetAnnouncement,
    addAndSpeak,
  ]);

  // ==========================================
  // COMMAND RESPONSE ENGINE
  // ==========================================

  const getCommandResponse = useCallback(
    (
      command: string,
    ): {
      type: MessageType;
      response: string;
    } => {
      const normalized = command.toLowerCase().trim();

      if (normalized.includes("status") || normalized.includes("system")) {
        return {
          type: "assistant",
          response: [
            "PHANTOM CORE system status report.",
            `Simulation engine is ${simulationRunning ? "running" : "stopped or paused"}.`,
            `${drones.length} virtual units are registered.`,
            `${activeDrones.length} units are currently in flight.`,
            `${returningDrones.length} units are returning to base.`,
            `Average virtual battery level is ${averageBattery.toFixed(0)} percent.`,
            "All displayed values belong to the local demonstration simulation.",
          ].join(" "),
        };
      }

      if (
        normalized.includes("fleet") ||
        normalized.includes("drone") ||
        normalized.includes("unit")
      ) {
        if (drones.length === 0) {
          return {
            type: "warning",
            response: "No virtual aircraft are currently registered.",
          };
        }

        const fleetDetails = drones
          .map(
            (drone) =>
              `${drone.name}, ${drone.id}, status ${drone.status.toLowerCase()}.`,
          )
          .join(" ");

        return {
          type: "assistant",
          response: `Fleet overview. ${drones.length} virtual units registered. ${fleetDetails}`,
        };
      }

      if (normalized.includes("battery") || normalized.includes("power")) {
        if (drones.length === 0) {
          return {
            type: "warning",
            response:
              "Battery report unavailable. No virtual units are registered.",
          };
        }

        const batteryDetails = drones
          .map(
            (drone) =>
              `${drone.name} has ${drone.battery.toFixed(0)} percent battery.`,
          )
          .join(" ");

        return {
          type: lowBatteryDrones.length > 0 ? "warning" : "assistant",
          response: [
            "Virtual battery report.",
            `Fleet average is ${averageBattery.toFixed(0)} percent.`,
            batteryDetails,
            lowBatteryDrones.length > 0
              ? `${lowBatteryDrones.length} units require battery monitoring.`
              : "No low battery warnings.",
          ].join(" "),
        };
      }

      if (
        normalized.includes("coordinate") ||
        normalized.includes("location") ||
        normalized.includes("position")
      ) {
        if (!selectedDrone) {
          return {
            type: "warning",
            response: "No selected virtual aircraft is available.",
          };
        }

        const latitude = selectedDrone.coordinates[1];
        const longitude = selectedDrone.coordinates[0];

        return {
          type: "assistant",
          response: [
            `Position report for ${selectedDrone.id}.`,
            `Latitude ${formatCoordinate(latitude, "North", "South")}.`,
            `Longitude ${formatCoordinate(longitude, "East", "West")}.`,
          ].join(" "),
        };
      }

      if (
        normalized.includes("direction") ||
        normalized.includes("heading") ||
        normalized.includes("compass")
      ) {
        if (!selectedDrone) {
          return {
            type: "warning",
            response: "No selected virtual aircraft is available.",
          };
        }

        return {
          type: "assistant",
          response: [
            `${selectedDrone.name}, unit ${selectedDrone.id},`,
            `is heading ${getDirection(selectedDrone.heading)}.`,
            `Heading ${selectedDrone.heading.toFixed(0)} degrees.`,
            `Current virtual speed is ${selectedDrone.speed.toFixed(1)} meters per second.`,
          ].join(" "),
        };
      }

      if (normalized.includes("altitude") || normalized.includes("height")) {
        if (!selectedDrone) {
          return {
            type: "warning",
            response: "No selected virtual aircraft is available.",
          };
        }

        return {
          type: "assistant",
          response: [
            `Altitude report for ${selectedDrone.id}.`,
            `Current virtual altitude is ${selectedDrone.altitude.toFixed(1)} meters.`,
            `Vertical speed is ${selectedDrone.verticalSpeed.toFixed(1)} meters per second.`,
          ].join(" "),
        };
      }

      if (normalized.includes("speed")) {
        if (!selectedDrone) {
          return {
            type: "warning",
            response: "No selected virtual aircraft is available.",
          };
        }

        return {
          type: "assistant",
          response: [
            `Speed report for ${selectedDrone.id}.`,
            `Current virtual ground speed is ${selectedDrone.speed.toFixed(1)} meters per second.`,
            `Vertical speed is ${selectedDrone.verticalSpeed.toFixed(1)} meters per second.`,
          ].join(" "),
        };
      }

      if (normalized.includes("mission")) {
        return {
          type: "assistant",
          response:
            "Mission status. The mission planner is a separate project module. This voice assistant currently reads the shared virtual fleet state, but does not have mission records connected.",
        };
      }

      if (normalized.includes("help") || normalized.includes("command")) {
        return {
          type: "assistant",
          response:
            "Available queries include system status, fleet overview, battery report, coordinates, direction report, altitude report, speed report and mission status. These are local demonstration responses, not physical aircraft commands.",
        };
      }

      return {
        type: "assistant",
        response:
          "Command received. I can currently provide system status, fleet overview, battery readings, coordinates, direction, altitude and speed reports. This demonstration assistant does not execute real aircraft commands.",
      };
    },
    [
      simulationRunning,
      drones,
      activeDrones.length,
      returningDrones.length,
      averageBattery,
      lowBatteryDrones.length,
      selectedDrone,
    ],
  );

  // ==========================================
  // SUBMIT COMMAND
  // ==========================================

  const submitCommand = useCallback(
    (command?: string) => {
      const commandText = (command ?? input).trim();
      if (!commandText) return;

      addMessage("user", commandText);
      setInput("");

      const result = getCommandResponse(commandText);

      const timerId = window.setTimeout(() => {
        addAndSpeak(result.type, result.response);
        responseTimersRef.current = responseTimersRef.current.filter(
          (id) => id !== timerId,
        );
      }, 250);

      responseTimersRef.current.push(timerId);
    },
    [input, addMessage, getCommandResponse, addAndSpeak],
  );

  // ==========================================
  // AUDIO CONTROLS
  // ==========================================

  const handleStop = useCallback(() => {
    speech.stop();
  }, [speech.stop]);

  const handleMute = useCallback(() => {
    audioActions.toggle();
  }, []);

  const handleClear = useCallback(() => {
    speech.stop();
    setMessages([]);
  }, [speech.stop]);

  const handleTestAnnouncement = useCallback(() => {
    const announcement =
      "Attention operator. PHANTOM CORE virtual command center is operational. All displayed telemetry is simulated.";
    addAndSpeak("system", announcement);
  }, [addAndSpeak]);

  const handleReadFleetReport = useCallback(() => {
    addAndSpeak("system", buildFleetAnnouncement());
  }, [buildFleetAnnouncement, addAndSpeak]);

  useEffect(() => {
    return () => {
      responseTimersRef.current.forEach((timerId) =>
        window.clearTimeout(timerId),
      );
      speech.stop();
      recognitionRef.current?.abort();
    };
  }, [speech.stop]);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Bot size={18} className="text-core-cyan" />
            <h2 className="text-xs font-bold tracking-[0.16em] text-slate-100">
              VOICE ASSISTANT
            </h2>
            <Badge variant="info">AI INTERFACE DEMO</Badge>
          </div>
          <p className="mt-1 text-[10px] text-slate-500">
            Virtual fleet reports, microphone input and operator-controlled
            audio
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`h-2 w-2 rounded-full ${
              speechSupported ? "animate-pulse bg-core-green" : "bg-core-red"
            }`}
          />
          <span
            className={`text-[9px] font-bold tracking-wider ${
              speechSupported ? "text-core-green" : "text-core-red"
            }`}
          >
            {speechSupported ? "TTS AVAILABLE" : "TTS UNAVAILABLE"}
          </span>
          <span
            className={`text-[9px] font-bold tracking-wider ${
              recognitionSupported ? "text-core-green" : "text-core-amber"
            }`}
          >
            {recognitionSupported ? "MIC AVAILABLE" : "MIC UNAVAILABLE"}
          </span>
        </div>
      </div>

      {/* MAIN INTERFACE */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(270px,0.75fr)]">
        {/* CONVERSATION */}
        <Card animated={false} className="flex min-h-[510px] flex-col !p-0">
          <div className="flex items-center justify-between border-b border-core-border px-4 py-4">
            <div className="flex items-center gap-3">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-core-cyan/20 bg-core-cyan/10 text-core-cyan">
                <AudioLines size={20} />
                <span className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-core-panel bg-core-green" />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-wider text-slate-100">
                  PHANTOM AI
                </p>
                <p className="mt-1 text-[9px] text-core-green">
                  VIRTUAL ASSISTANT ONLINE
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClear}
              title="Clear conversation"
              className="flex items-center gap-2 rounded-lg border border-core-border px-3 py-2 text-slate-400 transition hover:border-core-cyan/40 hover:text-core-cyan"
            >
              <X size={14} />
              <span className="text-[9px] font-semibold">CLEAR</span>
            </button>
          </div>

          {/* SPEECH VISUALIZER */}
          <div className="relative flex items-center justify-center overflow-hidden border-b border-core-border bg-[#071722] py-8">
            <div className="absolute h-32 w-32 rounded-full border border-core-cyan/10" />
            <div className="absolute h-24 w-24 rounded-full border border-core-cyan/20" />
            <div
              className={`relative flex h-16 w-16 items-center justify-center rounded-full border border-core-cyan/40 bg-core-cyan/10 text-core-cyan shadow-[0_0_35px_rgba(0,217,245,0.12)] ${
                isSpeaking || isListening ? "animate-pulse" : ""
              }`}
            >
              {isListening ? <Mic size={28} /> : <Waves size={28} />}
            </div>

            <div className="absolute bottom-3 flex h-6 items-center gap-1">
              {Array.from({ length: 9 }).map((_, index) => (
                <span
                  key={index}
                  className={`w-1 rounded-full bg-core-cyan/70 ${
                    isSpeaking || isListening ? "animate-pulse" : ""
                  }`}
                  style={{
                    height: `${6 + (index % 4) * 4}px`,
                    animationDelay: `${index * 80}ms`,
                  }}
                />
              ))}
            </div>

            <div className="absolute right-3 top-3">
              <Badge
                variant={
                  isListening
                    ? "success"
                    : isSpeaking
                      ? "success"
                      : isPaused
                        ? "warning"
                        : speech.status === "ERROR"
                          ? "danger"
                          : "neutral"
                }
              >
                {isListening
                  ? "LISTENING"
                  : isSpeaking
                    ? "SPEAKING"
                    : isPaused
                      ? "PAUSED"
                      : speech.status === "ERROR"
                        ? "SPEECH ERROR"
                        : "STANDBY"}
              </Badge>
            </div>
          </div>

          {/* MESSAGE HISTORY */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="flex min-h-36 items-center justify-center text-center">
                <div>
                  <Bot size={25} className="mx-auto mb-2 text-slate-600" />
                  <p className="text-[10px] text-slate-500">
                    Conversation cleared. Send a command to begin.
                  </p>
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.type === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-xl border p-3 ${
                    message.type === "user"
                      ? "border-core-cyan/20 bg-core-cyan/10"
                      : message.type === "warning"
                        ? "border-core-amber/20 bg-core-amber/5"
                        : message.type === "system"
                          ? "border-core-border bg-[#081923]"
                          : "border-core-green/15 bg-core-green/5"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-4">
                    <span className="text-[8px] font-bold tracking-wider text-slate-400">
                      {message.type === "user"
                        ? "OPERATOR"
                        : message.type === "system"
                          ? "SYSTEM"
                          : message.type === "warning"
                            ? "ALERT"
                            : "PHANTOM AI"}
                    </span>
                    <span className="font-mono text-[8px] text-slate-500">
                      {message.time}
                    </span>
                  </div>
                  <p className="text-[10px] leading-relaxed text-slate-200">
                    {message.text}
                  </p>
                </div>
              </div>
            ))}
            <div ref={messageEndRef} />
          </div>

          {/* COMMAND INPUT + MICROPHONE */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitCommand();
            }}
            className="border-t border-core-border p-3"
          >
            <div className="flex items-center gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-core-border bg-[#081923] px-3">
                <Bot size={14} className="shrink-0 text-core-cyan" />
                <input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Ask for fleet status, coordinates, direction..."
                  aria-label="Assistant command"
                  className="h-10 min-w-0 flex-1 bg-transparent text-[10px] text-slate-200 outline-none placeholder:text-slate-600"
                />
              </div>

              <button
                type="button"
                onClick={isListening ? stopListening : startListening}
                disabled={!recognitionSupported}
                title={
                  !recognitionSupported
                    ? "Speech recognition is not supported"
                    : isListening
                      ? "Stop microphone"
                      : "Start microphone"
                }
                aria-label={
                  isListening ? "Stop microphone" : "Start microphone"
                }
                aria-pressed={isListening}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  isListening
                    ? "border-core-red/40 bg-core-red/10 text-core-red"
                    : "border-core-border bg-[#081923] text-core-cyan hover:border-core-cyan/40"
                }`}
              >
                {isListening ? <MicOff size={15} /> : <Mic size={15} />}
              </button>

              <button
                type="submit"
                disabled={!input.trim()}
                title="Send command"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-core-cyan text-[#06121b] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={15} />
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[9px] text-slate-500">
                {isListening
                  ? "Microphone active. Speak clearly, then stop listening."
                  : recognitionSupported
                    ? "Tap the microphone to dictate. Review the text before sending."
                    : "Speech recognition is unavailable in this browser."}
              </p>
              {recognitionError && (
                <p role="alert" className="text-[9px] text-core-amber">
                  {recognitionError}
                </p>
              )}
            </div>
          </form>
        </Card>

        {/* ASSISTANT SETTINGS */}
        <div className="space-y-4">
          {/* VOICE CONFIGURATION */}
          <Card animated={false}>
            <div className="mb-4 flex items-center gap-2">
              <Settings2 size={15} className="text-core-cyan" />
              <h3 className="text-[10px] font-bold tracking-wider text-slate-200">
                VOICE CONFIGURATION
              </h3>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="assistant-voice"
                  className="mb-2 block text-[9px] font-bold text-slate-500"
                >
                  VOICE PROFILE
                </label>
                <select
                  id="assistant-voice"
                  value={speech.selectedVoice}
                  onChange={(event) => speech.setVoice(event.target.value)}
                  disabled={!speechSupported || speech.voices.length === 0}
                  className="h-10 w-full rounded-lg border border-core-border bg-[#081923] px-3 text-[10px] text-slate-200 outline-none focus:border-core-cyan/50"
                >
                  {speech.voices.length === 0 && (
                    <option value="">Loading system voices...</option>
                  )}
                  {speech.voices.map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[9px] text-slate-600">
                  {speech.voices.length} available system voices
                </p>
              </div>

              <SettingSlider
                id="assistant-rate"
                label="SPEECH SPEED"
                value={speech.rate}
                min={0.5}
                max={2}
                step={0.1}
                displayValue={`${speech.rate.toFixed(1)}x`}
                onChange={speech.setRate}
              />

              <SettingSlider
                id="assistant-pitch"
                label="SPEECH PITCH"
                value={speech.pitch}
                min={0}
                max={2}
                step={0.1}
                displayValue={speech.pitch.toFixed(1)}
                onChange={speech.setPitch}
              />

              <SettingSlider
                id="assistant-volume"
                label="SPEECH VOLUME"
                value={speech.volume}
                min={0}
                max={1}
                step={0.1}
                displayValue={`${Math.round(speech.volume * 100)}%`}
                onChange={speech.setVolume}
              />

              <button
                type="button"
                onClick={speech.resetSettings}
                className="w-full rounded-lg border border-core-border bg-[#081923] px-3 py-2.5 text-[9px] font-bold tracking-wider text-slate-400 transition hover:border-core-cyan/40 hover:text-core-cyan"
              >
                RESET VOICE SETTINGS
              </button>
            </div>
          </Card>

          {/* AUDIO CONTROLS */}
          <Card animated={false}>
            <div className="mb-4 flex items-center gap-2">
              <Volume2 size={15} className="text-core-cyan" />
              <h3 className="text-[10px] font-bold tracking-wider text-slate-200">
                AUDIO CONTROLS
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!isSpeaking}
                onClick={speech.pause}
                className="flex items-center justify-center gap-2 rounded-lg border border-core-border bg-[#081923] px-3 py-3 text-slate-400 transition hover:border-core-cyan/40 hover:text-core-cyan disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Pause size={14} />
                <span className="text-[9px] font-semibold">PAUSE</span>
              </button>

              <button
                type="button"
                disabled={!isPaused}
                onClick={speech.resume}
                className="flex items-center justify-center gap-2 rounded-lg border border-core-border bg-[#081923] px-3 py-3 text-slate-400 transition hover:border-core-cyan/40 hover:text-core-cyan disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Play size={14} />
                <span className="text-[9px] font-semibold">RESUME</span>
              </button>

              <button
                type="button"
                disabled={!isSpeaking && !isPaused}
                onClick={handleStop}
                className="col-span-2 flex items-center justify-center gap-2 rounded-lg border border-core-red/20 bg-core-red/5 px-3 py-3 text-core-red transition hover:bg-core-red/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CircleStop size={14} />
                <span className="text-[9px] font-semibold">STOP SPEECH</span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={!isMuted}
                onClick={handleMute}
                className={`col-span-2 flex items-center justify-center gap-2 rounded-lg border px-3 py-3 transition ${
                  isMuted
                    ? "border-core-border bg-[#081923] text-slate-400 hover:border-core-cyan/40"
                    : "border-core-green/30 bg-core-green/10 text-core-green"
                }`}
              >
                {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span className="text-[9px] font-semibold">
                  VOICE OUTPUT {isMuted ? "OFF" : "ON"}
                </span>
              </button>
            </div>

            {!speechSupported && (
              <p className="mt-3 text-[9px] leading-relaxed text-core-amber">
                Text-to-speech is not supported in this browser.
              </p>
            )}
            {isMuted && (
              <p className="mt-3 text-[9px] leading-relaxed text-slate-500">
                Audio output is disabled. Assistant responses remain visible in
                the conversation.
              </p>
            )}
          </Card>

          {/* AUTOMATIC ANNOUNCEMENTS */}
          <Card animated={false}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold text-slate-200">
                  AUTO ANNOUNCEMENTS
                </p>
                <p className="mt-1 text-[9px] text-slate-500">
                  Read a fleet report every 30 seconds
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={autoAnnouncements}
                disabled={isMuted || !speechSupported}
                onClick={() => setAutoAnnouncements((previous) => !previous)}
                className={`relative h-6 w-11 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  autoAnnouncements ? "bg-core-green" : "bg-slate-700"
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${
                    autoAnnouncements ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="mt-4 border-t border-core-border pt-3">
              <button
                type="button"
                onClick={handleReadFleetReport}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-core-border bg-[#081923] px-3 py-3 text-slate-400 transition hover:border-core-cyan/40 hover:text-core-cyan"
              >
                <Volume2 size={14} />
                <span className="text-[9px] font-semibold">
                  READ CURRENT FLEET REPORT
                </span>
              </button>

              <button
                type="button"
                onClick={handleTestAnnouncement}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-core-border bg-[#081923] px-3 py-3 text-slate-400 transition hover:border-core-cyan/40 hover:text-core-cyan"
              >
                <AudioLines size={14} />
                <span className="text-[9px] font-semibold">
                  TEST VOICE ANNOUNCEMENT
                </span>
              </button>
            </div>

            {autoAnnouncements && !isMuted && (
              <p className="mt-3 text-[9px] leading-relaxed text-core-green">
                Automatic fleet announcements are enabled.
              </p>
            )}
            {isMuted && (
              <p className="mt-3 text-[9px] leading-relaxed text-core-amber">
                Turn voice output ON before enabling automatic announcements.
              </p>
            )}
          </Card>
        </div>
      </div>

      {/* QUICK COMMANDS */}
      <Card animated={false}>
        <div className="mb-4 flex items-center gap-2">
          <Activity size={15} className="text-core-cyan" />
          <h3 className="text-[10px] font-bold tracking-wider text-slate-200">
            QUICK COMMANDS
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_COMMANDS.map((command) => (
            <button
              key={command}
              type="button"
              onClick={() => submitCommand(command)}
              className="rounded-lg border border-core-border bg-[#081923] px-3 py-2 text-[9px] font-semibold text-slate-400 transition hover:border-core-cyan/40 hover:bg-core-cyan/5 hover:text-core-cyan"
            >
              {command}
            </button>
          ))}
        </div>
      </Card>

      {/* SYSTEM NOTICE */}
      <div className="flex items-start gap-3 rounded-lg border border-core-amber/20 bg-core-amber/5 p-3">
        <ShieldAlert size={15} className="mt-0.5 shrink-0 text-core-amber" />
        <p className="text-[9px] leading-relaxed text-slate-400">
          VOICE SUBSYSTEM: Text-to-speech uses the browser&apos;s built-in
          speech synthesis. Voice output is OFF by default and only starts after
          the operator enables it. Microphone recognition is activated only when
          the operator presses the microphone button; recognized text is placed
          in the input field and must be reviewed and sent manually. Automatic
          announcements are optional and run every 30 seconds while voice output
          is enabled. This is a local demonstration assistant, not a live AI
          connection or physical drone-control system.
        </p>
      </div>
    </section>
  );
}
