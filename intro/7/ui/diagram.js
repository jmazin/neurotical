import { RESULTS, toPercent } from "../battery.js";
import { computeSum, computeOutput, predict } from "../neuron.js";

const $ = (id) => document.getElementById(id);

// Two decimals, with a true minus sign.
const format = (value) => value.toFixed(2).replace("-", "−");

// In brackets when negative, so the equation reads clearly.
const term = (value) => (value < 0 ? `(${format(value)})` : format(value));

// Fill in the neuron diagram for one input, or leave it blank when there is none.
export function drawNeuron(neuron, input) {
  if ("weight" in neuron) $("neuron-weight").textContent = `× ${format(neuron.weight)}`;
  $("neuron-bias").textContent = `bias ${format(neuron.bias)}`;

  if (input === null) {
    ["neuron-input", "neuron-sum", "neuron-output"].forEach((id) => ($(id).textContent = "—"));
    $("neuron-percent").textContent = $("neuron-prediction").textContent = "";
    $("neuron-equation").textContent = "Hover over the plot to send a battery level through the neuron.";
    return;
  }

  const sum = computeSum(neuron, input);
  const output = computeOutput(neuron, input);
  const { label, color } = RESULTS[predict(output)];

  $("neuron-input").textContent = format(input);
  $("neuron-percent").textContent = `${toPercent(input).toFixed(0)}% battery`;
  $("neuron-sum").textContent = format(sum);
  $("neuron-output").textContent = format(output);
  $("neuron-prediction").textContent = label;
  $("neuron-prediction").setAttribute("fill", color);

  const weighted = "weight" in neuron ? `${format(input)} × ${term(neuron.weight)}` : format(input);
  const comparison = predict(output) === 1 ? "is 0.5 or more" : "is below 0.5";
  $("neuron-equation").textContent =
    `sum = ${weighted} + ${term(neuron.bias)} = ${format(sum)}; ` +
    `sigmoid(${format(sum)}) = ${format(output)}, which ${comparison}, so it predicts “${label}”`;
}
