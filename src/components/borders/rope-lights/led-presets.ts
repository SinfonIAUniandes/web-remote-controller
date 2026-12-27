import type { LedPattern } from "./led-pattern";

/* ────────────────────────────────────────────────────────────────────────────
 * Ready-made patterns. A "theme" is just a pattern (or a few): there is one component, and what makes
 * it Halloween or Valentine's is what the LEDs are told to do. Copy one and change it.
 * ──────────────────────────────────────────────────────────────────────────── */

const RAINBOW_COLORS = ["#ff1a3c", "#ff8a00", "#ffe600", "#00e05a", "#00c8ff", "#3a4bff", "#b000ff"];

/* ── Halloween ─────────────────────────────────────────────────────────── */
export const WITCHING_PRESET: LedPattern = {
  name: "witching",
  accent: "#ff6a00",
  layers: [
    { kind: "segments", palette: ["#ff6a00", "#7c3aed"], period: 44, speed: 0.1, width: 1 },
    // a restless dimming, like candles in the wind
    { kind: "noise", palette: "#000000", period: 34, speed: 1.1, width: 0.6, opacity: 0.6 },
  ],
};

export const STORM_PRESET: LedPattern = {
  name: "storm",
  accent: "#a78bfa",
  layers: [
    { kind: "noise", palette: { stops: [[0, "#06010f"], [0.55, "#3b0a8a"], [1, "#8b5cf6"]] }, period: 180, speed: 0.1, width: 0.8 },
    { kind: "flash", palette: "#efe9ff", density: 0.5, width: 0.45, softness: 0.6, blend: "add" },
  ],
};

export const EMBER_PRESET: LedPattern = {
  name: "ember",
  accent: "#ff6a00",
  layers: [
    { kind: "noise", palette: { stops: [[0, "#120200"], [0.35, "#7a1400"], [0.7, "#ff6a00"], [1, "#ffd27a"]] }, period: 46, speed: 1.4, width: 0.9 },
    { kind: "noise", palette: { stops: [[0, "#000000"], [1, "#ffb347"]] }, period: 16, speed: 3.2, width: 0.5, blend: "add", opacity: 0.28, seed: 4 },
  ],
};

export const SLIME_PRESET: LedPattern = {
  name: "slime",
  accent: "#84cc16",
  layers: [
    { kind: "solid", palette: "#3b0764" },
    { kind: "comet", palette: { stops: [[0, "#14532d"], [0.55, "#84cc16"], [1, "#ecfccb"]] }, fade: true, period: 150, speed: 0.28, width: 0.6, softness: 0.4 },
    { kind: "sparkle", palette: ["#bef264", "#a3e635"], density: 0.12, speed: 0.8, width: 0.6, blend: "add" },
  ],
};

// A haunted house at night: a violet mist drifts along the rope, a single jack-o'-lantern flame crawls around it, and now
// and then a stretch of the rope lights up a sickly ghost-green for an instant. A few orange embers spark in between.
export const HAUNTING_PRESET: LedPattern = {
  name: "haunting",
  accent: "#ff7518",
  layers: [
    // the mist: near-black to violet, always shifting
    { kind: "noise", palette: { stops: [[0, "#07020f"], [0.55, "#2d0a52"], [1, "#5b21b6"]] }, period: 150, speed: 0.12, width: 0.7, seed: 6 },
    // the flame: period 0 = one slow lap of the whole rope, with a long fading tail
    { kind: "comet", palette: { stops: [[0, "#7a1f00"], [0.5, "#ff7518"], [1, "#ffd27a"]] }, fade: true, period: 0, speed: 0.06, width: 0.14, softness: 0.6, blend: "add" },
    // ghost light: about one burst every 6-7 seconds, covering a third of the rope, flickering twice like lightning
    { kind: "flash", palette: "#9dff4a", density: 0.15, width: 0.32, softness: 0.7, blend: "add", opacity: 0.85, seed: 5 },
    { kind: "sparkle", palette: ["#ff7518", "#ffb347"], density: 0.08, speed: 0.8, width: 0.5, blend: "add", seed: 8 },
  ],
};

/* ── Valentine's ───────────────────────────────────────────────────────── */
export const HEARTBEAT_PRESET: LedPattern = {
  name: "heartbeat",
  accent: "#ff2e63",
  layers: [
    { kind: "gradient", palette: ["#ff2e63", "#ff77b0", "#c8174f"], period: 0, speed: 0.04 },
    // a lub-dub that travels around the rope
    { kind: "pulse", curve: "heartbeat", speed: 0.85, spread: 420, floor: 0.16, blend: "modulate" },
  ],
};

export const SWEETHEART_PRESET: LedPattern = {
  name: "sweetheart",
  accent: "#ff5fa2",
  layers: [
    { kind: "solid", palette: "#5d0b33" },
    { kind: "chase", palette: "#ff5fa2", period: 90, speed: 0.3, width: 0.42, softness: 0.7, blend: "add" },
    { kind: "chase", palette: "#ffe1ee", period: 90, speed: 0.3, width: 0.1, softness: 0.8, blend: "add", opacity: 0.8 },
  ],
};

export const CUPID_PRESET: LedPattern = {
  name: "cupid",
  accent: "#ffb3d1",
  layers: [
    { kind: "wave", palette: { stops: [[0, "#ff4d8d"], [1, "#ffc1da"]] }, period: 150, speed: 0.12, width: 0.9 },
    { kind: "sparkle", palette: ["#ffffff", "#ffe1ee", "#ffd0e4"], density: 0.28, speed: 1.3, width: 0.55, blend: "add" },
  ],
};

// Two lovers running around the rope in opposite directions, each at its own pace, so they meet in a different place
// every lap. Where they cross their lights add up and flare almost white, like a kiss; a few hearts sparkle around them.
export const LOVERS_PRESET: LedPattern = {
  name: "lovers",
  accent: "#ff4f9a",
  layers: [
    // the night they run through: a deep wine that slowly breathes along the rope
    { kind: "wave", palette: { stops: [[0, "#2a0415"], [1, "#7a1040"]] }, period: 170, speed: 0.05, width: 0.6 },
    // period 0 = one lap of the whole rope; the sign of the speed is the direction
    { kind: "comet", palette: { stops: [[0, "#b3124f"], [0.6, "#ff4f9a"], [1, "#ffd0e2"]] }, fade: true, period: 0, speed: 0.09, width: 0.2, softness: 0.55, blend: "add" },
    { kind: "comet", palette: { stops: [[0, "#c2185b"], [0.6, "#ff8fb8"], [1, "#fff1f6"]] }, fade: true, period: 0, speed: -0.13, width: 0.2, softness: 0.55, blend: "add" },
    { kind: "sparkle", palette: ["#ffffff", "#ffc2d9"], density: 0.1, speed: 0.7, width: 0.5, blend: "add", seed: 3 },
  ],
};

/* ── Christmas ─────────────────────────────────────────────────────────── */
export const CANDY_CANE_PRESET: LedPattern = {
  name: "candy cane",
  accent: "#ff1f3d",
  layers: [{ kind: "segments", palette: ["#ff1f3d", "#ffffff"], period: 20, speed: 0.18, width: 1 }],
};

export const NOEL_PRESET: LedPattern = {
  name: "noel",
  accent: "#18c964",
  layers: [
    { kind: "segments", palette: ["#ff2a2a", "#18c964"], period: 46, speed: -0.2, width: 0.86, softness: 0.4 },
  ],
};

export const TWINKLE_PRESET: LedPattern = {
  name: "twinkle",
  accent: "#ffb45a",
  layers: [
    { kind: "solid", palette: "#ffb45a", opacity: 0.22 },
    { kind: "sparkle", palette: ["#ff4d4d", "#47e085", "#ffd166", "#6ec1ff"], density: 0.4, speed: 1.1, width: 0.7, blend: "add" },
  ],
};

/* ── Anything goes ─────────────────────────────────────────────────────── */
export const OCEAN_PRESET: LedPattern = {
  name: "ocean",
  accent: "#38bdf8",
  layers: [
    { kind: "wave", palette: { stops: [[0, "#031b3a"], [0.55, "#0ea5e9"], [1, "#a5f3fc"]] }, period: 130, speed: 0.14, width: 0.7 },
    { kind: "noise", palette: { stops: [[0, "#000000"], [1, "#67e8f9"]] }, period: 40, speed: 0.6, blend: "add", opacity: 0.25, seed: 2 },
  ],
};

export const AURORA_PRESET: LedPattern = {
  name: "aurora",
  accent: "#34d399",
  layers: [
    { kind: "gradient", palette: ["#10b981", "#22d3ee", "#8b5cf6", "#ec4899", "#22d3ee"], period: 520, speed: 0.04 },
    { kind: "noise", palette: "#000000", period: 120, speed: 0.22, width: 0.5, opacity: 0.7, seed: 9 },
  ],
};

export const RAINBOW_PRESET: LedPattern = {
  name: "rainbow",
  accent: "#ffe600",
  layers: [{ kind: "gradient", palette: RAINBOW_COLORS, period: 0, speed: 0.12 }],
};

export const WARM_WHITE_PRESET: LedPattern = {
  name: "warm white",
  accent: "#ffd9a0",
  layers: [{ kind: "solid", palette: "#ffd9a0" }],
};

export const DEFAULT_PATTERNS: LedPattern[] = [
  WITCHING_PRESET,
  STORM_PRESET,
  EMBER_PRESET,
  SLIME_PRESET,
  HAUNTING_PRESET,
  HEARTBEAT_PRESET,
  SWEETHEART_PRESET,
  CUPID_PRESET,
  LOVERS_PRESET,
  CANDY_CANE_PRESET,
  NOEL_PRESET,
  TWINKLE_PRESET,
  OCEAN_PRESET,
  AURORA_PRESET,
  RAINBOW_PRESET,
  WARM_WHITE_PRESET,
];
