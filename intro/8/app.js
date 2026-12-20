import { draw, inputAt } from "./ui/canvas.js";
import { drawDiagram } from "./ui/diagram.js";
import { buildSliders, syncSliders } from "./ui/sliders.js";
import { initNetwork, computeOutput, calcMetrics, finiteDiff as learn } from "./network.js";
import { TOAST, toPercent } from "./toast.js";
import { data } from "./training-data/typical.js";

const $ = (id) => document.getElementById(id);
const el = {
  canvas: $("canvas"),
  days: $("settings"),
  accuracy: $("accuracy"),
  cost: $("cost"),
  steps: $("steps"),
  learn: $("learn"),
  step: $("step"),
  reset: $("reset"),
  learnRate: $("learn-rate"),
  setting: $("setting"),
  prediction: $("prediction"),
  predictionLabel: $("prediction-label"),
  predictionOutput: $("prediction-output"),
};

let network;
let steps = 0;

// The setting under the pointer, and whether a click has pinned it there.
let probe = null;
let pinned = false;

renderSettings();
reset();
document.body.classList.remove("is-loading");

// New random numbers, and the step count back to 0.
function reset() {
  network = initNetwork();
  steps = 0;
  buildSliders(network, render);
  render();
}

function render() {
  draw(network, data, { probe: pinned ? probe : null });

  const { correct, cost } = calcMetrics(network, data);
  const allRight = correct === data.length;
  el.accuracy.textContent = allRight ? `All ${data.length} settings right` : `${correct} of ${data.length} settings right`;
  el.accuracy.classList.toggle("score--done", allRight);
  el.cost.textContent = cost.toFixed(3);
  el.steps.textContent = steps.toLocaleString("en");

  syncSliders(network);
  renderPrediction();
}

// The 12 settings with their outcomes and targets. It never changes, so it is drawn once.
function renderSettings() {
  const color = (outcome) => (outcome === "perfect" ? TOAST[1].color : TOAST[0].color);
  const row = (heading, cells) => `<tr><th scope="row">${heading}</th>${cells.join("")}</tr>`;
  el.days.innerHTML =
    row("Setting", data.map(({ input }) => `<td>${Math.round(toPercent(input))}%</td>`)) +
    row("Toast", data.map(({ outcome }) => `<td style="color: ${color(outcome)}">${outcome}</td>`)) +
    row("Target", data.map(({ target }) => `<td>${target[0]}</td>`));
}

function renderPrediction() {
  drawDiagram(network, probe === null ? null : [probe]);
  if (probe === null) {
    el.setting.textContent = "setting: --";
    el.predictionLabel.textContent = el.predictionOutput.textContent = "";
    return;
  }
  const output = computeOutput([probe], network);
  const { label, color } = TOAST[Number(output >= 0.5)];
  el.setting.textContent = `setting: ${(probe * 100).toFixed(1)}%`;
  el.prediction.style.color = color;
  el.predictionLabel.textContent = label;
  el.predictionOutput.textContent = `output: ${output.toFixed(3)}`;
}

// Hovering previews a setting; clicking pins it on the plot; double-clicking unpins it.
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

el.reset.addEventListener("click", () => {
  stopLearning();
  reset();
});

// Learning: a hidden layer takes thousands of steps, so Learn takes several on every animation frame.
const DEFAULT_RATE = 3;
const STEPS_PER_FRAME = 10;
let frame = null;
el.learnRate.value = DEFAULT_RATE;

function learnRate() {
  const rate = +el.learnRate.value;
  return Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_RATE;
}

function takeSteps(count) {
  for (let i = 0; i < count; i++) learn(network, data, learnRate());
  steps += count;
  render();
}

function animate() {
  takeSteps(STEPS_PER_FRAME);
  frame = requestAnimationFrame(animate);
}

function startLearning() {
  el.learn.textContent = "Stop";
  el.step.disabled = true;
  animate();
}

function stopLearning() {
  cancelAnimationFrame(frame);
  frame = null;
  el.learn.textContent = "Learn";
  el.step.disabled = false;
}

el.learn.addEventListener("click", () => (frame ? stopLearning() : startLearning()));
el.step.addEventListener("click", () => takeSteps(1));
