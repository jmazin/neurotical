import { TOAST } from "../toast.js";
import { forwardPass, computeOutput } from "../network.js";

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const WIDTH = 500;
const HEIGHT = 300;
canvas.width = WIDTH;
canvas.height = HEIGHT;

// The plot area inside the canvas, leaving room for labels. AXIS_Y is where the toaster axis sits.
const LEFT = WIDTH * 0.04;
const RIGHT = WIDTH - LEFT;
const TOP = HEIGHT * 0.06;
const AXIS_Y = HEIGHT * 0.88;
const DOT_RADIUS = WIDTH / 100;

// Outputs land between 0 and 1. An output of 0.5 or more predicts "perfect".
const Y_LABELS = [0, 0.25, 0.5, 0.75, 1];
const THRESHOLD = 0.5;

// Each hidden neuron's curve gets its own color, matching the diagram.
export const HIDDEN_COLORS = ["#7a5cc7", "#1f9e89"];

// Setting 0–1 ↔ canvas x.
function toX(input) {
  return LEFT + input * (RIGHT - LEFT);
}

function toInputAtX(x) {
  return (x - LEFT) / (RIGHT - LEFT);
}

// Output → canvas y, with 1 at the top.
function toY(output) {
  return AXIS_Y - output * (AXIS_Y - TOP);
}

// The setting under the pointer, ignoring its vertical position.
export function inputAt(event) {
  const x = (event.offsetX / canvas.clientWidth) * WIDTH;
  return Math.max(0, Math.min(1, toInputAtX(x)));
}

const output = (network, input) => computeOutput([input], network);

export function draw(network, data, { probe = null } = {}) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawPredictions(network);
  drawSettingAxis();
  drawOutputGrid();

  // Keep the curves and anything on them inside the plot.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, TOP - DOT_RADIUS, WIDTH, AXIS_Y - TOP + 2 * DOT_RADIUS);
  ctx.clip();

  // The two hidden neurons' own S curves, dashed, under the output.
  HIDDEN_COLORS.forEach((color, h) => {
    drawCurve((input) => forwardPass([input], network).acts[1][h], color, [6, 4], WIDTH / 300);
  });
  drawCurve((input) => output(network, input), "#222", [], WIDTH / 200);

  // Every setting gets a dotted line to its target, 1 for perfect and 0 for raw or burnt: its error.
  data.forEach(({ input, target }) => {
    const y = output(network, input[0]);
    if (Math.abs(y - target[0]) < 0.005) return;
    ctx.strokeStyle = TOAST[target[0]].color;
    ctx.lineWidth = WIDTH / 250;
    ctx.setLineDash([2, 3]);
    drawLine(toX(input[0]), toY(y), toX(input[0]), toY(target[0]));
    ctx.setLineDash([]);
  });

  // Each setting's output, colored by how the toast actually came out.
  data.forEach(({ input, target }) => drawDot(toX(input[0]), toY(output(network, input[0])), TOAST[target[0]].color));

  if (probe !== null) drawDot(toX(probe), toY(output(network, probe)), "#222");
  ctx.restore();
}

// Shade each column of pixels by the network's prediction at that setting.
function drawPredictions(network) {
  for (let x = 0; x < WIDTH; x++) {
    const [r, g, b] = TOAST[Number(output(network, toInputAtX(x)) >= THRESHOLD)].predictionColor;
    ctx.fillStyle = `rgb(${r} ${g} ${b} / 0.22)`;
    ctx.fillRect(x, 0, 1, HEIGHT);
  }
}

// Axes and gridlines stay quiet so the data stands out.
function drawSettingAxis() {
  ctx.strokeStyle = "#9a9a9a";
  ctx.fillStyle = "#6b6b6b";
  ctx.font = `${WIDTH / 40}px system-ui, -apple-system, sans-serif`;
  ctx.lineWidth = WIDTH / 500;
  drawLine(LEFT, AXIS_Y, RIGHT, AXIS_Y);
  ctx.textAlign = "center";
  for (let percent = 0; percent <= 100; percent += 25) {
    const x = toX(percent / 100);
    drawLine(x, AXIS_Y, x, AXIS_Y + WIDTH / 100);
    ctx.fillText(`${percent}%`, x, HEIGHT * 0.95);
  }
}

// Output gridlines, faint; the target lines at 0 and 1, a little darker; then the 0.5 line, darkest: an
// output on or above it predicts "perfect".
function drawOutputGrid() {
  ctx.textAlign = "left";
  ctx.lineWidth = WIDTH / 1000;
  ctx.strokeStyle = "#e3e3e3";
  Y_LABELS.forEach((value) => {
    drawLine(LEFT, toY(value), RIGHT, toY(value));
    ctx.fillText(value, LEFT + 4, toY(value) - 4);
  });

  ctx.strokeStyle = "#b5b5b5";
  ctx.lineWidth = WIDTH / 500;
  drawLine(LEFT, toY(0), RIGHT, toY(0));
  drawLine(LEFT, toY(1), RIGHT, toY(1));

  ctx.strokeStyle = "#555";
  ctx.lineWidth = WIDTH / 350;
  drawLine(LEFT, toY(THRESHOLD), RIGHT, toY(THRESHOLD));
}

// A function of the setting, drawn across the whole dial.
function drawCurve(f, color, dash, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (let x = LEFT; x <= RIGHT; x++) ctx.lineTo(x, toY(f(toInputAtX(x))));
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawLine(x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// A dot with a white ring, so overlapping dots stay distinct.
function drawDot(x, y, color) {
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.strokeStyle = "white";
  ctx.lineWidth = 2;
  ctx.arc(x, y, DOT_RADIUS, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}
