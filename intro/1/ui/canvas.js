import { RESULTS, toInput } from "../battery.js";

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const WIDTH = 500;
const HEIGHT = 70;
canvas.width = WIDTH;
canvas.height = HEIGHT;

// The battery axis runs across the middle, with room for labels underneath.
const LEFT = WIDTH * 0.04;
const RIGHT = WIDTH - LEFT;
const AXIS_Y = HEIGHT * 0.45;
const DOT_RADIUS = WIDTH / 100;

// Battery level 0–100% ↔ canvas x.
function toX(percent) {
  return LEFT + toInput(percent) * (RIGHT - LEFT);
}

// The battery level under the pointer, as a whole percentage.
export function percentAt(event) {
  const x = (event.offsetX / canvas.clientWidth) * WIDTH;
  const percent = ((x - LEFT) / (RIGHT - LEFT)) * 100;
  return Math.round(Math.max(0, Math.min(100, percent)));
}

// Days below the cutoff are predicted to die; days at or above it, to make it.
export function draw(cutoff, data) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawShading(cutoff);
  drawAxis();
  data.forEach(({ input, target }) => drawDot(toX(input * 100), AXIS_Y, RESULTS[target].color));
  drawCutoff(cutoff);
}

function drawShading(cutoff) {
  const x = toX(cutoff);
  const shade = (rgb) => `rgb(${rgb.join(" ")} / 0.18)`;
  ctx.fillStyle = shade(RESULTS[0].backgroundColor);
  ctx.fillRect(0, 0, x, HEIGHT);
  ctx.fillStyle = shade(RESULTS[1].backgroundColor);
  ctx.fillRect(x, 0, WIDTH - x, HEIGHT);
}

function drawAxis() {
  ctx.strokeStyle = "#9a9a9a";
  ctx.fillStyle = "#6b6b6b";
  ctx.font = `${WIDTH / 40}px system-ui, -apple-system, sans-serif`;
  ctx.lineWidth = 1;
  ctx.textAlign = "center";
  drawLine(LEFT, AXIS_Y, RIGHT, AXIS_Y);
  for (let percent = 0; percent <= 100; percent += 25) {
    drawLine(toX(percent), AXIS_Y, toX(percent), AXIS_Y + 5);
    ctx.fillText(`${percent}%`, toX(percent), HEIGHT * 0.92);
  }
}

function drawCutoff(cutoff) {
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 2;
  drawLine(toX(cutoff), 4, toX(cutoff), AXIS_Y + 10);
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
