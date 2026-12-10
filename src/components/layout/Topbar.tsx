import { useEffect, useState } from "react";
import {
  Bell,
  ChevronDown,
  Clock3,
  Menu,
  Search,
  Wifi,
  Volume2,
  VolumeX,
} from "lucide-react";

import { APP_CONFIG } from "../../config/app.config";
import { audioActions, useAudioStore } from "../../store/audio.store";

export default function Topbar() {
  const [time, setTime] = useState(new Date());

  // Shared audio state with VoiceAssistant
  const { enabled: audioEnabled } = useAudioStore();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const handleAudioToggle = () => {
    audioActions.toggle();
  };

  return (
    <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-core-border bg-core-bg/95 px-4 backdrop-blur-xl md:px-7">
      {/* LEFT: BRAND / NETWORK */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-400 transition hover:bg-core-panel-light lg:hidden"
        >
          <Menu size={19} />
        </button>

        <div>
          <p className="text-[9px] tracking-[0.2em] text-slate-500">
            {APP_CONFIG.subtitle}
          </p>

          <p className="mt-1 text-xs font-semibold tracking-wider text-slate-100">
            COMMAND NETWORK
          </p>
        </div>
      </div>

      {/* CENTER: SYSTEM STATUS */}
      <div className="hidden items-center gap-5 xl:flex">
        <div className="flex items-center gap-2 rounded-md border border-core-green/20 bg-core-green/5 px-3 py-2">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-core-green" />

          <span className="text-[9px] font-bold tracking-wider text-core-green">
            SIMULATION ACTIVE
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Wifi size={15} className="text-core-green" />
          LOCAL CONNECTION
        </div>
      </div>

      {/* RIGHT: NAVBAR ACTIONS */}
      <div className="flex items-center gap-3 md:gap-5">
        {/* AUDIO CONTROL */}
        <button
          type="button"
          onClick={handleAudioToggle}
          title={
            audioEnabled ? "Turn voice output off" : "Turn voice output on"
          }
          aria-label={
            audioEnabled ? "Turn voice output off" : "Turn voice output on"
          }
          aria-pressed={audioEnabled}
          className={`flex h-9 items-center gap-2 rounded-lg border px-2.5 transition-all duration-200 md:px-3 ${
            audioEnabled
              ? "border-core-green/30 bg-core-green/10 text-core-green shadow-[0_0_15px_rgba(24,230,160,0.08)]"
              : "border-core-border bg-core-panel text-slate-400 hover:border-core-cyan/40 hover:text-core-cyan"
          }`}
        >
          {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}

          <span className="text-[9px] font-bold tracking-wider">
            AUDIO {audioEnabled ? "ON" : "OFF"}
          </span>
        </button>

        {/* SEARCH */}
        <button
          type="button"
          title="Search"
          aria-label="Search"
          className="text-slate-400 transition hover:text-core-cyan"
        >
          <Search size={18} />
        </button>

        {/* NOTIFICATIONS */}
        <button
          type="button"
          title="Notifications"
          aria-label="Notifications"
          className="relative text-slate-400 transition hover:text-core-cyan"
        >
          <Bell size={18} />

          <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-core-red" />
        </button>

        {/* SYSTEM CLOCK */}
        <div className="hidden items-center gap-2 border-l border-core-border pl-4 sm:flex">
          <Clock3 size={15} className="text-core-cyan" />

          <div className="text-right">
            <p className="font-mono text-xs tabular-nums text-slate-200">
              {time.toLocaleTimeString()}
            </p>

            <p className="text-[9px] text-slate-500">
              {time.toLocaleDateString()}
            </p>
          </div>

          <ChevronDown size={13} className="text-slate-500" />
        </div>
      </div>
    </header>
  );
}
