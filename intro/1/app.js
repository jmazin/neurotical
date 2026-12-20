import { draw, percentAt } from "./ui/canvas.js";
import { RESULTS, toPercent } from "./battery.js";
import { data } from "./training-data/typical.js";

const $ = (id) => document.getElementById(id);
const el = {
  days: $("days"),
  canvas: $("canvas"),
  score: $("score"),
  cutoff: $("cutoff"),
  cutoffValue: $("cutoff-value"),
  cutoffMeaning: $("cutoff-meaning"),
  reset: $("reset"),
};

// Start at 0%, so every day is predicted to make it.
let cutoff = 0;

// A day is predicted to make it when its battery level is at or above the cutoff.
const predict = (input) => (Math.round(toPercent(input)) >= cutoff ? 1 : 0);

renderDays();
render();
document.body.classList.remove("is-loading");

function render() {
  draw(cutoff, data);

  const correct = data.filter(({ input, target }) => predict(input) === target).length;
  const allRight = correct === data.length;
  el.score.textContent = allRight ? `All ${data.length} days right` : `${correct} of ${data.length} days right`;
  el.score.classList.toggle("score--done", allRight);

  el.cutoff.value = cutoff;
  el.cutoffValue.textContent = `${cutoff}%`;
  el.cutoffMeaning.textContent =
    cutoff === 0 ? "Predicts “made it” at any battery level." : `Predicts “made it” at ${cutoff}% battery or more.`;
}

// The table of days, in the order they happened. Left unsorted, so the plot is what reveals the pattern.
function renderDays() {
  const row = (heading, cells) => `<tr><th scope="row">${heading}</th>${cells.join("")}</tr>`;
  el.days.innerHTML =
    `<tr><td></td>${data.map((_, i) => `<th scope="col">Day ${i + 1}</th>`).join("")}</tr>` +
    row("Battery", data.map(({ input }) => `<td>${Math.round(toPercent(input))}%</td>`)) +
    row("Outcome", data.map(({ target }) => {
      const { label, color } = RESULTS[target];
      return `<td style="color: ${color}">${label}</td>`;
    }));
}

function setCutoff(percent) {
  cutoff = percent;
  render();
}

// Press on the plot to move the cutoff there, and drag to keep moving it.
el.canvas.addEventListener("pointerdown", (e) => {
  el.canvas.setPointerCapture(e.pointerId);
  setCutoff(percentAt(e));
});

el.canvas.addEventListener("pointermove", (e) => {
  if (el.canvas.hasPointerCapture(e.pointerId)) setCutoff(percentAt(e));
});

el.cutoff.addEventListener("input", (e) => setCutoff(+e.target.value));
el.reset.addEventListener("click", () => setCutoff(0));
