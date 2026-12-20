import { draw, inputAt } from "./ui/canvas.js";
import { drawNeuron } from "./ui/diagram.js";
import { createNeuron, computeOutput, predict, countCorrect, cost, learn } from "./neuron.js";
import { RESULTS, toPercent } from "./battery.js";
// The same 8 days as lessons 1 to 6.
import { data } from "./training-data/typical.js";

const $ = (id) => document.getElementById(id);
const el = {
  canvas: $("canvas"),
  accuracy: $("accuracy"),
  cost: $("cost"),
  learn: $("learn"),
  step: $("step"),
  learnRate: $("learn-rate"),
  cutoff: $("cutoff"),
  battery: $("battery"),
  prediction: $("prediction"),
  predictionLabel: $("prediction-label"),
  predictionOutput: $("prediction-output"),
  reset: $("reset"),
  weight: $("weight"),
  weightValue: $("weight-value"),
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

  el.cutoff.textContent = describeCutoff(neuron);

  el.weight.value = neuron.weight;
  el.weightValue.textContent = formatNumber(neuron.weight);
  el.bias.value = neuron.bias;
  el.biasValue.textContent = formatNumber(neuron.bias);

  renderPrediction();
}

// Two decimals, with a true minus sign.
function formatNumber(value) {
  return value.toFixed(2).replace("-", "−");
}

// Which whole battery levels the neuron says "made it" for, asked of the neuron itself so the sentence always
// matches its predictions. The sigmoid only rises or only falls, so those levels are one run touching 0% or 100%:
// from the cutoff up with a positive weight, from the cutoff down with a negative one.
function describeCutoff(neuron) {
  const levels = Array.from({ length: 101 }, (_, percent) => percent);
  const madeIt = levels.filter((percent) => predict(computeOutput(neuron, percent / 100)) === 1);
  if (madeIt.length === levels.length) return "Predicts “made it” at any battery level.";
  if (madeIt.length === 0) return "Predicts “died” at every battery level.";
  if (madeIt.includes(100)) return `Predicts “made it” at ${madeIt[0]}% battery or more.`;
  return `Predicts “made it” at ${madeIt.at(-1)}% battery or less.`;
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
  el.predictionOutput.textContent = `output: ${output.toFixed(3)}`;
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

el.weight.addEventListener("input", (e) => {
  neuron.weight = +e.target.value;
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
// Squaring makes every error smaller than 1 smaller still, so the learn rate goes up again.
const DEFAULT_RATE = 10;
const STEP_MS = 60;
let timer = null;
el.learnRate.value = DEFAULT_RATE;

function learnRate() {
  const rate = +el.learnRate.value;
  return Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_RATE;
}

// Take one step. Returns false once neither number moves much. With a weight, that takes a very long time:
// the weight can always grow a little more, so Stop usually ends learning here.
function takeStep() {
  const before = { ...neuron };
  learn(neuron, data, learnRate());
  render();
  return Math.abs(neuron.weight - before.weight) + Math.abs(neuron.bias - before.bias) > 0.0001;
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

