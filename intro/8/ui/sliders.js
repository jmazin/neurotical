import { HIDDEN_COLORS } from "./canvas.js";

const container = document.getElementById("sliders");

// Two decimals, with a true minus sign.
const format = (value) => value.toFixed(2).replace("-", "−");

// One group per neuron: a slider for each weight, then one for the bias. Hidden neurons' headings match their
// curve colors on the plot.
export function buildSliders(network, onChange) {
  container.innerHTML = "";
  network.slice(1).flat().forEach((neuron, n) => {
    const group = document.createElement("div");
    group.className = "neuron-sliders";
    const heading = document.createElement("h2");
    heading.textContent = neuron.name[0].toUpperCase() + neuron.name.slice(1);
    if (n < HIDDEN_COLORS.length) heading.style.color = HIDDEN_COLORS[n];
    group.append(heading);

    neuron.weights.forEach((_, i) => {
      const name = neuron.weights.length > 1 ? `Weight from hidden ${i + 1}` : "Weight";
      group.append(slider(`${n}-weight-${i}`, name, (value) => (neuron.weights[i] = value)));
    });
    group.append(slider(`${n}-bias`, "Bias", (value) => (neuron.bias = value)));
    container.append(group);
  });

  function slider(id, name, set) {
    const label = document.createElement("label");
    label.className = "slider__label";
    label.htmlFor = `slider-${id}`;
    label.textContent = name;

    const row = document.createElement("div");
    row.className = "slider";
    const input = Object.assign(document.createElement("input"), {
      type: "range", id: `slider-${id}`, min: -25, max: 25, step: 0.01,
    });
    const output = document.createElement("output");
    output.id = `slider-value-${id}`;
    output.htmlFor = input.id;
    input.addEventListener("input", (e) => {
      set(+e.target.value);
      onChange();
    });
    row.append(input, output);

    const wrapper = document.createElement("div");
    wrapper.append(label, row);
    return wrapper;
  }
}

// Move every slider to the network's current numbers.
export function syncSliders(network) {
  network.slice(1).flat().forEach((neuron, n) => {
    neuron.weights.forEach((weight, i) => update(`${n}-weight-${i}`, weight));
    update(`${n}-bias`, neuron.bias);
  });
}

function update(id, value) {
  document.getElementById(`slider-${id}`).value = value;
  document.getElementById(`slider-value-${id}`).textContent = format(value);
}
