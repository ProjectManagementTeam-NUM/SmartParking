import type { mn } from "./mn";

// Typed as `typeof mn`, so a missing or extra key is a compile error.
export const en: typeof mn = {
  app: {
    driverTitle: "Find free parking",
    dashboardTitle: "Operator dashboard",
    landingTitle: "Smart Parking",
  },
  common: {
    loading: "Loading…",
    error: "Could not load data",
  },
  parking: {
    free: "{{free}}/{{total}} free",
    status: {
      AVAILABLE: "Available",
      FULL: "Full",
    },
  },
  slot: {
    state: {
      FREE: "Free",
      OCCUPIED: "Occupied",
      UNKNOWN: "Unknown",
    },
    suggested: "Park here",
  },
  gate: {
    label: "Entrance gate",
    position: {
      OPEN: "Open",
      CLOSED: "Closed",
    },
  },
  connection: {
    reconnecting: "Reconnecting…",
    lastUpdated: "last updated {{seconds}}s ago",
  },
  language: {
    label: "Language",
    mn: "МН",
    en: "EN",
  },
  driver: {
    live: "Live",
    back: "All parkings",
    slots: "Parking slots",
    distanceM: "{{value}} m",
    distanceKm: "{{value}} km",
    notFound: "Parking not found",
    fullTitle: "{{name}} is full",
    fullSuggest: "{{name}}: {{free}} free slots",
    fullSwitch: "Switch to {{name}}",
    fullNoAlternative: "No other parking has free slots right now",
  },
  dashboard: {
    sites: "Sites",
  },
  landing: {
    heroTitle: "Make your parking smart",
    heroBody: "Deliver real-time free-space information to drivers.",
    cta: "Request a pilot",
    liveTitle: "Right now",
  },
};
