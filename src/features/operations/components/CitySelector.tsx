import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  MapPin,
  ChevronDown,
  Navigation,
  LocateFixed,
  Globe2,
  Search,
  Check,
  Crosshair,
  Map,
  X,
  Compass,
} from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";

import {
  CITY_LOCATIONS,
  DEFAULT_CITY_ID,
  getCityById,
} from "../../../config/map.config";

interface CitySelectorProps {
  map: MapLibreMap | null;
}

export default function CitySelector({ map }: CitySelectorProps) {
  const [selectedCity, setSelectedCity] = useState(DEFAULT_CITY_ID);
  const [isFlying, setIsFlying] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectorRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const activeCity = getCityById(selectedCity);

  const filteredCities = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return CITY_LOCATIONS;

    return CITY_LOCATIONS.filter((city) =>
      `${city.name} ${city.state} ${city.country}`
        .toLowerCase()
        .includes(query),
    );
  }, [search]);

  const navigateToCity = useCallback(
    (cityId: string) => {
      const city = getCityById(cityId);

      if (!city || !map) return;

      setSelectedCity(cityId);
      setIsOpen(false);
      setSearch("");
      setIsFlying(true);

      map.flyTo({
        center: city.coordinates,
        zoom: city.zoom,
        pitch: 0,
        bearing: 0,
        speed: 1.2,
        curve: 1.4,
        essential: true,
      });
    },
    [map],
  );

  const handleResetLocation = useCallback(() => {
    navigateToCity(DEFAULT_CITY_ID);
  }, [navigateToCity]);

  // Close dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        selectorRef.current &&
        !selectorRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearch("");
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setSearch("");
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Synchronize the selected city with the map.
  useEffect(() => {
    if (!map) {
      setIsFlying(false);
      return;
    }

    const handleMoveStart = () => setIsFlying(true);
    const handleMoveEnd = () => setIsFlying(false);

    map.on("movestart", handleMoveStart);
    map.on("moveend", handleMoveEnd);

    const center = map.getCenter();

    const nearestCity = CITY_LOCATIONS.find((city) => {
      const longitudeDifference = Math.abs(city.coordinates[0] - center.lng);
      const latitudeDifference = Math.abs(city.coordinates[1] - center.lat);

      return longitudeDifference < 0.01 && latitudeDifference < 0.01;
    });

    if (nearestCity) {
      setSelectedCity(nearestCity.id);
    }

    return () => {
      map.off("movestart", handleMoveStart);
      map.off("moveend", handleMoveEnd);
    };
  }, [map]);

  useEffect(() => {
    if (!isOpen) return;

    const timeout = window.setTimeout(() => {
      searchRef.current?.focus();
    }, 100);

    return () => window.clearTimeout(timeout);
  }, [isOpen]);

  const isDefaultCity = selectedCity === DEFAULT_CITY_ID;

  return (
    <div ref={selectorRef} className="relative w-full max-w-full">
      {/* MAIN LOCATION CONTROL */}
      <motion.div
        layout
        className={`relative overflow-hidden rounded-xl border bg-[#091923]/95 shadow-[0_12px_45px_rgba(0,0,0,0.35)] backdrop-blur-2xl transition-colors duration-300 ${
          isOpen
            ? "border-cyan-400/40"
            : "border-[#294553] hover:border-cyan-400/25"
        }`}
      >
        {/* Subtle cyan glow */}
        <div className="pointer-events-none absolute -right-12 -top-16 h-32 w-32 rounded-full bg-cyan-400/[0.07] blur-3xl" />

        <div className="relative flex items-center gap-3 p-3">
          {/* LOCATION ICON */}
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/[0.08]">
            <MapPin size={20} className="text-cyan-400" />

            <motion.span
              animate={{ scale: [1, 1.25, 1], opacity: [1, 0.5, 1] }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#091923] bg-emerald-400"
            />
          </div>

          {/* CITY INFORMATION */}
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-1.5">
              <Globe2 size={10} className="text-cyan-400" />

              <span className="text-[8px] font-bold tracking-[0.2em] text-slate-500">
                OPERATING LOCATION
              </span>

              <span className="ml-auto rounded border border-emerald-400/15 bg-emerald-400/[0.07] px-1.5 py-0.5 text-[7px] font-bold tracking-wider text-emerald-400">
                LIVE
              </span>
            </div>

            <button
              type="button"
              disabled={!map}
              onClick={() => setIsOpen((previous) => !previous)}
              aria-expanded={isOpen}
              aria-haspopup="listbox"
              aria-label="Select operating city"
              className="group flex w-full items-center gap-2 text-left outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="truncate text-[13px] font-bold tracking-wide text-white transition-colors group-hover:text-cyan-300">
                {activeCity?.name ?? "Select Location"}
              </span>

              <motion.span
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                className="ml-auto shrink-0 text-cyan-400"
              >
                <ChevronDown size={15} />
              </motion.span>
            </button>

            <p className="mt-1 truncate text-[9px] tracking-wide text-slate-500">
              {activeCity
                ? `${activeCity.state}, ${activeCity.country}`
                : "Choose an operating location"}
            </p>
          </div>

          {/* RESET BUTTON */}
          <button
            type="button"
            onClick={handleResetLocation}
            disabled={!map || isDefaultCity}
            title="Return to default operating location"
            aria-label="Reset to default location"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#294553] bg-white/[0.02] text-slate-400 transition-all duration-200 hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <LocateFixed size={16} />
          </button>
        </div>

        {/* BOTTOM STATUS BAR */}
        <div className="flex items-center justify-between border-t border-white/[0.05] bg-black/10 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="relative flex h-1.5 w-1.5">
              {isFlying && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                  isFlying
                    ? "bg-cyan-400"
                    : map
                      ? "bg-emerald-400"
                      : "bg-slate-500"
                }`}
              />
            </span>

            <span className="text-[8px] font-bold tracking-[0.16em] text-slate-400">
              {isFlying
                ? "REPOSITIONING MAP"
                : map
                  ? "MAP SYSTEM READY"
                  : "MAP INITIALIZING"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Navigation
              size={11}
              className={
                isFlying ? "animate-pulse text-cyan-400" : "text-emerald-400"
              }
            />

            <span
              className={`text-[8px] font-bold tracking-wider ${
                isFlying ? "text-cyan-400" : "text-emerald-400"
              }`}
            >
              {isFlying ? "MOVING" : "READY"}
            </span>
          </div>
        </div>
      </motion.div>

      {/* CITY DROPDOWN */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute right-0 top-full z-50 mt-2 w-full overflow-hidden rounded-xl border border-[#294553] bg-[#091923]/[0.98] shadow-[0_20px_60px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
          >
            {/* DROPDOWN HEADER */}
            <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-3">
              <div>
                <div className="flex items-center gap-2">
                  <Crosshair size={13} className="text-cyan-400" />
                  <span className="text-[9px] font-bold tracking-[0.18em] text-white">
                    LOCATION SELECTOR
                  </span>
                </div>

                <p className="mt-1 pl-5 text-[8px] tracking-wide text-slate-500">
                  SELECT OPERATIONAL REGION
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setSearch("");
                }}
                aria-label="Close location selector"
                className="rounded-md p-1.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-white"
              >
                <X size={14} />
              </button>
            </div>

            {/* SEARCH */}
            <div className="border-b border-white/[0.06] p-3">
              <div className="flex items-center gap-2 rounded-lg border border-[#294553] bg-[#06121b] px-3 transition-colors focus-within:border-cyan-400/50">
                <Search size={14} className="shrink-0 text-slate-500" />

                <input
                  ref={searchRef}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search city or state..."
                  className="h-9 min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-slate-600"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="text-slate-500 hover:text-white"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* CITY LIST HEADER */}
            <div className="flex items-center justify-between px-3 pb-2 pt-3">
              <span className="text-[8px] font-bold tracking-[0.16em] text-slate-500">
                AVAILABLE LOCATIONS
              </span>

              <span className="font-mono text-[9px] text-cyan-400">
                {String(filteredCities.length).padStart(2, "0")} /{" "}
                {String(CITY_LOCATIONS.length).padStart(2, "0")}
              </span>
            </div>

            {/* CITY LIST */}
            <div
              role="listbox"
              aria-label="Available operating cities"
              className="max-h-[260px] overflow-y-auto px-2 pb-2 [scrollbar-color:#294553_transparent] [scrollbar-width:thin]"
            >
              {filteredCities.length > 0 ? (
                filteredCities.map((city, index) => {
                  const isSelected = selectedCity === city.id;

                  return (
                    <motion.button
                      key={city.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: Math.min(index * 0.015, 0.12) }}
                      onClick={() => navigateToCity(city.id)}
                      className={`group relative mb-1 flex w-full items-center gap-3 overflow-hidden rounded-lg border px-3 py-2.5 text-left transition-all duration-200 ${
                        isSelected
                          ? "border-cyan-400/25 bg-cyan-400/[0.09]"
                          : "border-transparent hover:border-white/[0.06] hover:bg-white/[0.04]"
                      }`}
                    >
                      {isSelected && (
                        <motion.div
                          layoutId="active-city-indicator"
                          className="absolute bottom-2 left-0 top-2 w-[2px] rounded-r bg-cyan-400"
                        />
                      )}

                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          isSelected
                            ? "border-cyan-400/25 bg-cyan-400/10 text-cyan-300"
                            : "border-[#294553] bg-[#102735] text-slate-500 group-hover:text-cyan-300"
                        }`}
                      >
                        <Map size={14} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-[11px] font-bold ${
                            isSelected ? "text-cyan-300" : "text-slate-200"
                          }`}
                        >
                          {city.name}
                        </p>

                        <p className="mt-0.5 truncate text-[8px] tracking-wide text-slate-500">
                          {city.state}, {city.country}
                        </p>
                      </div>

                      {isSelected ? (
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="text-[7px] font-bold tracking-wider text-cyan-400">
                            ACTIVE
                          </span>
                          <Check size={13} className="text-cyan-400" />
                        </div>
                      ) : (
                        <ChevronDown
                          size={13}
                          className="-rotate-90 shrink-0 text-slate-600 transition-colors group-hover:text-cyan-400"
                        />
                      )}
                    </motion.button>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Search size={20} className="mb-2 text-slate-600" />
                  <p className="text-[10px] font-semibold text-slate-400">
                    No locations found
                  </p>
                  <p className="mt-1 text-[8px] text-slate-600">
                    Try another city or state name.
                  </p>
                </div>
              )}
            </div>

            {/* DROPDOWN FOOTER */}
            <div className="flex items-center justify-between border-t border-white/[0.06] bg-black/20 px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <Compass size={11} className="text-cyan-400" />
                <span className="text-[8px] tracking-wide text-slate-500">
                  MAP NAVIGATION SYSTEM
                </span>
              </div>

              <button
                type="button"
                onClick={handleResetLocation}
                disabled={selectedCity === DEFAULT_CITY_ID}
                className="text-[8px] font-bold tracking-wider text-cyan-400 transition hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-30"
              >
                RESET DEFAULT
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
