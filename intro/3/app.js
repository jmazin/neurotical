import { draw, inputAt } from "./ui/canvas.js";
import { drawNeuron } from "./ui/diagram.js";
import { createNeuron, computeOutput, predict, countCorrect, cost } from "./neuron.js";
import { RESULTS, toPercent } from "./battery.js";
// The same 8 days as lesson 2. messy.js is kept for a later lesson.
import { data } from "./training-data/typical.js";

const $ = (id) => document.getElementById(id);
const el = {
  canvas: $("canvas"),
  accuracy: $("accuracy"),
  cost: $("cost"),
  cutoff: $("cutoff"),
  battery: $("battery"),
  prediction: $("prediction"),
  predictionLabel: $("prediction-label"),
  predictionOutput: $("prediction-output"),
  reset: $("reset"),
  bias: $("bias"),
  biasValue: $("bias-value"),
};

let neuron = createNeuron();

// The input under the pointer, and whether a click has pinned it there.
let probe = null;
let pinned = false;

render();
document.body.classList.remove("is-loading");


function render() {
  // Shading is always on: it shows what the neuron predicts at every battery level.
  draw(neuron, data, { probe: pinned ? probe : null });

  const correct = countCorrect(neuron, data);
  const allRight = correct === data.length;
  el.accuracy.textContent = allRight ? `All ${data.length} days right` : `${correct} of ${data.length} days right`;
  el.accuracy.classList.toggle("score--done", allRight);
  el.cost.textContent = cost(neuron, data).toFixed(3);

  el.cutoff.textContent = describeCutoff(neuron.bias);

  el.bias.value = neuron.bias;
  el.biasValue.textContent = formatBias(neuron.bias);

  renderPrediction();
}

// Two decimals, with a true minus sign.
function formatBias(bias) {
  return bias.toFixed(2).replace("-", "−");
}

// The output crosses 0 where input + bias = 0, so at input = −bias. Rounding up gives the lowest whole
// percentage the neuron says "made it" for.
function describeCutoff(bias) {
  const percent = Math.ceil(toPercent(-bias) - 1e-9);
  if (percent <= 0) return "Predicts “made it” at any battery level.";
  if (percent > 100) return "Predicts “died” at every battery level.";
  return `Predicts “made it” at ${percent}% battery or more.`;
}

function renderPrediction() {
  drawNeuron(neuron, probe);
  if (probe === null) {
    el.battery.textContent = "battery: --";
    el.predictionLabel.textContent = el.predictionOutput.textContent = "";
    return;
  }
  const output = computeOutput(neuron, probe);
  const { label, color } = RESULTS[predict(output)];
  el.battery.textContent = `battery: ${toPercent(probe).toFixed(1)}%`;
  el.prediction.style.color = color;
  el.predictionLabel.textContent = label;
  el.predictionOutput.textContent = `sum: ${output.toFixed(3)}`;
}

// Hovering previews a battery level; clicking pins it on the plot; double-clicking unpins it.
el.canvas.addEventListener("mousemove", (e) => {
  if (pinned) return;
  probe = inputAt(e);
  renderPrediction();
});

el.canvas.addEventListener("mouseout", () => {
  if (pinned) return;
  probe = null;
  renderPrediction();
});

el.canvas.addEventListener("click", (e) => {
  pinned = true;
  probe = inputAt(e);
  render();
});

el.canvas.addEventListener("dblclick", () => {
  pinned = false;
  probe = null;
  render();
});

el.bias.addEventListener("input", (e) => {
  neuron.bias = +e.target.value;
  render();
});

el.reset.addEventListener("click", () => {
  neuron = createNeuron();
  render();
});

