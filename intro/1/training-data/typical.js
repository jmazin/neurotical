import { toInput } from "../battery.js";

// Battery level when leaving the house, and whether the phone lasted until bedtime (1 = made it, 0 = died),
// in the order the days happened. The table shows this order; the plot lines the days up by battery level.
const days = [
  [70, 1],
  [25, 0],
  [90, 1],
  [55, 0],
  [10, 0],
  [100, 1],
  [40, 0],
  [80, 1],
];

export const data = days.map(([percent, target]) => ({ input: toInput(percent), target }));
