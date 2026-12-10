import {
  Radar,
  Map,
  RadioTower,
  ChartNoAxesCombined,
  History,
  Settings,
  Shield,
} from "lucide-react";

export const navigationItems = [
  {
    label: "Operations",
    path: "/operations",
    icon: Radar,
    description: "Live command center",
  },
  {
    label: "Mission Planner",
    path: "/mission-planner",
    icon: Map,
    description: "Mission configuration",
  },
  {
    label: "Fleet Command",
    path: "/fleet",
    icon: RadioTower,
    description: "Drone management",
  },
  {
    label: "Analytics",
    path: "/analytics",
    icon: ChartNoAxesCombined,
    description: "Operational intelligence",
  },
  {
    label: "Playback",
    path: "/playback",
    icon: History,
    description: "Mission recordings",
  },
];

export const systemNavigation = [
  {
    label: "System Settings",
    path: "/settings",
    icon: Settings,
  },
  {
    label: "Security",
    path: "/security",
    icon: Shield,
  },
];
