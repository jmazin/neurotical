import { draw, inputAt } from "./ui/canvas.js";
import { drawNeuron } from "./ui/diagram.js";
import { createNeuron, computeOutput, predict, countCorrect, cost, gradient, learn } from "./neuron.js";
import { RESULTS, toPercent } from "./battery.js";
// The same 8 days as lessons 1 to 3.
import { data } from "./training-data/typical.js";

const $ = (id) => document.getElementById(id);
const el = {
  canvas: $("canvas"),
  accuracy: $("accuracy"),
  cost: $("cost"),
  gradient: $("gradient"),
  learn: $("learn"),
  step: $("step"),
  learnRate: $("learn-rate"),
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
  el.gradient.textContent = formatGradient(gradient(neuron, data));

  el.cutoff.textContent = describeCutoff(neuron.bias);

  el.bias.value = neuron.bias;
  el.biasValue.textContent = formatBias(neuron.bias);

  renderPrediction();
}

// Three decimals with a true minus sign, or a plain 0 once nothing is on the wrong side.
function formatGradient(value) {
  if (Math.abs(value) < 0.0005) return "0";
  return value.toFixed(3).replace("-", "−");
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
  stopLearning();
  neuron = createNeuron();
  render();
});

// Learning: one step at a time with Step, or a step every 60 ms with Learn, so the line visibly moves.
const DEFAULT_RATE = 0.05;
const STEP_MS = 60;
let timer = null;
el.learnRate.value = DEFAULT_RATE;

function learnRate() {
  const rate = +el.learnRate.value;
  return Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_RATE;
}

// Take one step. Returns false once the bias stops moving, which happens when the gradient is 0.
function takeStep() {
  const before = neuron.bias;
  learn(neuron, data, learnRate());
  render();
  return Math.abs(neuron.bias - before) > 1e-9;
}

function startLearning() {
  el.learn.textContent = "Stop";
  el.step.disabled = true;
  timer = setInterval(() => {
    if (!takeStep()) stopLearning();
  }, STEP_MS);
}

function stopLearning() {
  clearInterval(timer);
  timer = null;
  el.learn.textContent = "Learn";
  el.step.disabled = false;
}

el.learn.addEventListener("click", () => (timer ? stopLearning() : startLearning()));
el.step.addEventListener("click", takeStep);

