// Logical canvas DPI (96 px per inch) and 300 DPI export multiplier.
export const LOGICAL_DPI = 96;
export const EXPORT_PIXEL_RATIO = 300 / LOGICAL_DPI;
export const MARGIN_PX = 48;
export const BACKGROUND_IMAGES = [
  {
    id: "tropical",
    label: "Tropical foliage",
    src: new URL("../background/background-1.jpeg", import.meta.url).href,
  },
];

export function clamp(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function createDefaultState() {
  const defaultDiameter = 1;
  return {
    orientation: "landscape",
    title: "Super Star Chart",
    name: "",
    showName: true,
    backgroundImage: "none",
    diameterIn: defaultDiameter,
    autoSpacing: true,
    spacingIn: Number((defaultDiameter * 0.5).toFixed(2)),
    countingMode: "row",
    rewardLabel: "TREAT",
    showStepNumbers: true,
    stages: [
      { id: "st-1", count: 2, rewards: 3 },
      { id: "st-2", count: 3, rewards: 2 },
      { id: "st-3", count: 5, rewards: 2 },
    ],
  };
}
