import { toInput } from "../toast.js";

// Toaster settings: too low is raw, too high is burnt, and only the middle is perfect.
// Target 1 = perfect, 0 = raw or burnt.
const raw = [5, 15, 28, 40];
const perfect = [52, 60, 68, 75];
const burnt = [85, 90, 95, 100];

export const data = [
  ...raw.map((percent) => ({ input: toInput(percent), target: [0], outcome: "raw" })),
  ...perfect.map((percent) => ({ input: toInput(percent), target: [1], outcome: "perfect" })),
  ...burnt.map((percent) => ({ input: toInput(percent), target: [0], outcome: "burnt" })),
];
