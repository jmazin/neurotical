import { TOAST } from "../toast.js";
import { forwardPass } from "../network.js";
import { HIDDEN_COLORS } from "./canvas.js";

// The network drawn like the neuron in lessons 2 to 7: each neuron is a sum circle with its bias box, then a
// sigmoid box. The setting feeds both hidden neurons, and both feed the output neuron.
const svg = document.getElementById("diagram");
const caption = document.getElementById("diagram-caption");

const R = 28; // sum circle radius
const BOX = { w: 50, h: 36 }; // sigmoid box
const SETTING = { x: 35, y: 150 };
const HIDDEN = [
  { x: 190, y: 70, biasAbove: true },
  { x: 190, y: 230, biasAbove: false },
];
const OUTPUT = { x: 430, y: 150 };
const RESULT = { x: 600, y: 150 };

// Two decimals, with a true minus sign.
const format = (value) => value.toFixed(2).replace("-", "−");
const term = (value) => (value < 0 ? `(${format(value)})` : format(value));

export function drawDiagram(network, input) {
  const pass = input ? forwardPass(input, network) : null;
  const value = (v) => (pass ? format(v) : "—");
  const hidden = network[1];
  const out = network[2][0];
  const parts = [defs()];

  // Setting box.
  parts.push(label(SETTING.x, SETTING.y - 30, "setting"));
  parts.push(`<rect x="${SETTING.x - 33}" y="${SETTING.y - 22}" width="66" height="44" rx="3" fill="white" stroke="#444" />`);
  parts.push(bold(SETTING.x, SETTING.y + 5, pass ? format(input[0]) : "—"));
  if (pass) parts.push(label(SETTING.x, SETTING.y + 40, `${Math.round(input[0] * 100)}%`));

  // Hidden neurons: an arrow in from the setting with its weight, then sum, bias and sigmoid.
  HIDDEN.forEach((pos, h) => {
    const neuron = hidden[h];
    parts.push(arrow(SETTING.x + 33, SETTING.y, pos.x, pos.y, `× ${format(neuron.weights[0])}`, h === 0 ? -10 : 18));
    parts.push(neuronShape(pos, `hidden ${h + 1}`, neuron.bias, pass ? value(pass.sums[1][h]) : "—", HIDDEN_COLORS[h]));

    // The hidden neuron's output sits by its sigmoid box, then travels to the output neuron with its weight.
    const right = pos.x + R + 20 + BOX.w;
    parts.push(bold(right - BOX.w / 2, pos.biasAbove ? pos.y + BOX.h / 2 + 18 : pos.y - BOX.h / 2 - 8, value(pass?.acts[1][h] ?? 0)));
    parts.push(arrow(right, pos.y, OUTPUT.x, OUTPUT.y, `× ${format(out.weights[h])}`, h === 0 ? -10 : 18));
  });

  // Output neuron, then the output box with the prediction under it.
  parts.push(neuronShape({ ...OUTPUT, biasAbove: false }, "output neuron", out.bias, pass ? value(pass.sums[2][0]) : "—", "#444"));
  const outRight = OUTPUT.x + R + 20 + BOX.w;
  parts.push(line(outRight, OUTPUT.y, RESULT.x - 33, OUTPUT.y));
  parts.push(label(RESULT.x, RESULT.y - 30, "output"));
  parts.push(`<rect x="${RESULT.x - 33}" y="${RESULT.y - 22}" width="66" height="44" rx="3" fill="white" stroke="#444" />`);
  parts.push(bold(RESULT.x, RESULT.y + 5, pass ? format(pass.acts[2][0]) : "—"));

  if (pass) {
    const { label: prediction, color } = TOAST[Number(pass.acts[2][0] >= 0.5)];
    parts.push(`<text x="${RESULT.x}" y="${RESULT.y + 40}" font-weight="600" fill="${color}">${prediction}</text>`);
    const [h1, h2] = pass.acts[1];
    const sum = pass.sums[2][0];
    caption.textContent =
      `output’s sum = ${format(h1)} × ${term(out.weights[0])} + ${format(h2)} × ${term(out.weights[1])} + ` +
      `${term(out.bias)} = ${format(sum)}; sigmoid(${format(sum)}) = ${format(pass.acts[2][0])}, ` +
      `so it predicts “${prediction}”`;
  } else {
    caption.textContent = "Hover over the plot to send a toaster setting through the network.";
  }

  svg.innerHTML = parts.join("");
}

// A sum circle with its bias box (above or below) and a sigmoid box to its right.
function neuronShape({ x, y, biasAbove }, name, bias, sum, stroke) {
  const boxX = x + R + 20;
  const biasY = biasAbove ? y - R - 40 : y + R + 16;
  const biasArrow = biasAbove
    ? `<line x1="${x}" y1="${biasY + 24}" x2="${x}" y2="${y - R - 2}" stroke="#9a9a9a" marker-end="url(#net-arrow)" />`
    : `<line x1="${x}" y1="${biasY}" x2="${x}" y2="${y + R + 2}" stroke="#9a9a9a" marker-end="url(#net-arrow)" />`;
  return `
    ${label(boxX + BOX.w / 2, biasAbove ? y - BOX.h / 2 - 8 : y + BOX.h / 2 + 16, name)}
    <rect x="${x - 45}" y="${biasY}" width="90" height="24" rx="3" fill="white" stroke="#9a9a9a" />
    <text x="${x}" y="${biasY + 16}" font-size="12">bias ${format(bias)}</text>
    ${biasArrow}
    <circle cx="${x}" cy="${y}" r="${R}" fill="white" stroke="${stroke}" stroke-width="2" />
    <text x="${x}" y="${y - 6}" fill="#6b6b6b" font-size="11">sum</text>
    ${bold(x, y + 12, sum)}
    ${line(x + R, y, boxX, y)}
    <rect x="${boxX}" y="${y - BOX.h / 2}" width="${BOX.w}" height="${BOX.h}" rx="3" fill="white" stroke="#444" />
    <path d="M${boxX + 8} ${y + 10} C ${boxX + 25} ${y + 10}, ${boxX + 25} ${y - 10}, ${boxX + BOX.w - 8} ${y - 10}"
      fill="none" stroke="#222" stroke-width="2" />`;
}

// An arrow from a point to the edge of a sum circle, with its weight written along the way.
function arrow(x1, y1, cx, cy, text, offset) {
  const length = Math.hypot(cx - x1, cy - y1);
  const x2 = cx - ((cx - x1) / length) * (R + 2);
  const y2 = cy - ((cy - y1) / length) * (R + 2);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + offset;
  return `${line(x1, y1, x2, y2)}
    <text x="${mx}" y="${my}" font-weight="600" paint-order="stroke" stroke="white" stroke-width="4">${text}</text>`;
}

function line(x1, y1, x2, y2) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#444" marker-end="url(#net-arrow)" />`;
}

function label(x, y, text) {
  return `<text x="${x}" y="${y}" fill="#6b6b6b">${text}</text>`;
}

function bold(x, y, text) {
  return `<text x="${x}" y="${y}" font-weight="600">${text}</text>`;
}

function defs() {
  return `<defs>
    <marker id="net-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#444" />
    </marker>
  </defs>`;
}
