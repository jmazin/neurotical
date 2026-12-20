import { draw, inputAt } from "./ui/canvas.js";
import { drawNeuron } from "./ui/diagram.js";
import { createNeuron, computeOutput, predict, countCorrect, cost, learn } from "./neuron.js";
import { RESULTS, toPercent } from "./battery.js";
// The same 8 days as lessons 1 to 4.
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
  days: $("days"),
  bias: $("bias"),
  biasValue: $("bias-value"),
};

let neuron = createNeuron();

// The input under the pointer, and whether a click has pinned it there.
let probe = null;
let pinned = false;

renderDays();
render();
document.body.classList.remove("is-loading");

// The 8 days, sorted by battery, with their targets. No day numbers: lesson 1 numbered them in another order.
function renderDays() {
  const row = (heading, cells) => `<tr><th scope="row">${heading}</th>${cells.join("")}</tr>`;
  el.days.innerHTML =
    row("Battery", data.map(({ input }) => `<td>${Math.round(toPercent(input))}%</td>`)) +
    row("Outcome", data.map(({ target }) => {
      const { label, color } = RESULTS[target];
      return `<td style="color: ${color}">${label}</td>`;
    })) +
    row("Target", data.map(({ target }) => `<td>${target}</td>`));
}


function render() {
  // Shading is always on: it shows what the neuron predicts at every battery level.
  draw(neuron, data, { probe: pinned ? probe : null });

  const correct = countCorrect(neuron, data);
  const allRight = correct === data.length;
  el.accuracy.textContent = allRight ? `All ${data.length} days right` : `${correct} of ${data.length} days right`;
  el.accuracy.classList.toggle("score--done", allRight);
  el.cost.textContent = cost(neuron, data).toFixed(3);

  el.cutoff.textContent = describeCutoff(neuron);

  el.bias.value = neuron.bias;
  el.biasValue.textContent = formatBias(neuron.bias);

  renderPrediction();
}

// Two decimals, with a true minus sign.
function formatBias(bias) {
  return bias.toFixed(2).replace("-", "−");
}

// Which whole battery levels the neuron says "made it" for, asked of the neuron itself so the sentence always
// matches its predictions.
function describeCutoff(neuron) {
  const levels = Array.from({ length: 101 }, (_, percent) => percent);
  const madeIt = levels.filter((percent) => predict(computeOutput(neuron, percent / 100)) === 1);
  if (madeIt.length === levels.length) return "Predicts “made it” at any battery level.";
  if (madeIt.length === 0) return "Predicts “died” at every battery level.";
  return `Predicts “made it” at ${madeIt[0]}% battery or more.`;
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
// The sigmoid's gradients are gentle, so the learn rate starts bigger than lesson 4's.
const DEFAULT_RATE = 4;
const STEP_MS = 60;
let timer = null;
el.learnRate.value = DEFAULT_RATE;

function learnRate() {
  const rate = +el.learnRate.value;
  return Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_RATE;
}

// Take one step. Returns false once the bias barely moves: the sigmoid's gradient only shrinks toward 0,
// so learning would otherwise creep on long after anything visible changes.
function takeStep() {
  const before = neuron.bias;
  learn(neuron, data, learnRate());
  render();
  return Math.abs(neuron.bias - before) > 0.0001;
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

