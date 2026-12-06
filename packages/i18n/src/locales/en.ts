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
    source: {
      LIVE: "Real sensor",
      SIMULATED: "Simulated",
    },
    suggested: "Park here",
    accessible: "Accessible bay",
  },
  gate: {
    label: "Entrance gate",
    closedFull: "Gate closed — full",
    willAdmit: "Lets cars in",
    willDeny: "Keeps cars out",
    position: {
      OPEN: "Open",
      CLOSED: "Closed",
    },
    decision: {
      OPENED: "Let in",
      DENIED: "Denied",
    },
    lastDecision: "Last decision: {{decision}}, {{time}}",
    lastDecisionNoTime: "Last decision: {{decision}}",
    noDecision: "No decisions yet",
  },
  connection: {
    live: "Live",
    reconnecting: "Reconnecting…",
    offline: "Offline",
    secondsAgo: "{{seconds}}s ago",
    stale:
      "Last updated {{seconds}}s ago. The numbers below may be out of date. Everything reloads as soon as we reconnect.",
    retryNow: "Retry now",
  },
  language: {
    label: "Language",
    mn: "МН",
    en: "EN",
  },
  driver: {
    nearbyTitle: "Nearby parking",
    sortedByDistance: "Sorted by distance from you.",
    sortedDefault: "Location unavailable, showing the default order.",
    recommendLabel: "Recommended for you",
    recommendAway: "{{distance}} away.",
    recommendLastOne: "Only one free slot left, decide quickly.",
    recommendFree: "{{free}} free slots.",
    recommendView: "View {{name}}",
    allParkings: "All parkings",
    siteCount: "Sites: {{count}}",
    back: "All parkings",
    address: "Address: {{address}}",
    freeOf: "/{{total}} free",
    freeSlots: "free slots",
    unknownNote:
      "A grey bar is a slot whose device has been silent for more than 15 seconds. It is never counted as free.",
    slots: "Parking slots",
    slotMap: "Slot map",
    pickSlot: "Choose slot {{label}}",
    suggestedTitle: "Suggested slot: {{label}}",
    pickedTitle: "Your slot: {{label}}",
    suggestedRule: "Lowest-numbered free slot.",
    pickedRule: "You picked it on the slot map.",
    sensorRule: "Real sensor ({{sensor}}).",
    sourceRule: {
      LIVE: "Real sensor.",
      SIMULATED: "Driven by the simulator.",
    },
    chooseSlot: "Choose slot {{label}}",
    chosen: "Slot {{label}} is yours. Head to the entrance gate.",
    distanceM: "{{value}} m",
    distanceKm: "{{value}} km",
    notFound: "Parking not found",
    fullTitle: "{{name}} is full",
    fullSuggest: "{{name}} has {{free}} free slots.",
    fullSuggestAway: "{{name}} has {{free}} free slots, {{distance}} from here.",
    gateWillDeny: "The entrance gate will not let you in.",
    fullSwitch: "Switch to {{name}}",
    fullNoAlternative: "No other parking has free slots right now",
    errorBody: "Could not reach the server. Check your internet connection and try again.",
    retry: "Try again",
  },
  dashboard: {
    sites: "Sites",
    overrideConfirm:
      "{{label}} has a real sensor ({{sensor}}). Override the sensor state manually?",
    online: "Online",
    offline: "Offline",
    eventTypes: {
      "slot.changed": "Slot state changed",
      "slot.overridden": "Slot overridden by operator",
      "gate.opened": "Gate opened",
      "gate.denied": "Gate denied",
      "device.online": "Device online",
      "device.offline": "Device offline",
    },
  },
  landing: {
    heroTitle: "Make your parking smart",
    heroBody: "Deliver real-time free-space information to drivers.",
    cta: "Request a pilot",
    liveTitle: "Right now",
  },
};
