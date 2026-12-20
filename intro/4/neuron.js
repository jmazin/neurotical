// The same neuron and cost as lesson 3. This lesson adds learning: the neuron moves its own bias downhill
// on the cost.

// An output at or above the threshold predicts the phone makes it through the day.
export const THRESHOLD = 0;

export function createNeuron() {
  return { bias: 0 };
}

// The sum of the input and the bias.
export function computeOutput(neuron, input) {
  return input + neuron.bias;
}

// The step: 1 = made it, 0 = died, matching the targets in the training data.
export function predict(output) {
  return output >= THRESHOLD ? 1 : 0;
}

// How many days the neuron predicts correctly.
export function countCorrect(neuron, data) {
  return data.filter(({ input, target }) => predict(computeOutput(neuron, input)) === target).length;
}

// How wrong one day is. A day on the right side of 0 has no loss. A day on the wrong side has a loss of
// how far past 0 its sum is.
export function loss(neuron, { input, target }) {
  const sum = computeOutput(neuron, input);
  return target === 1 ? Math.max(0, -sum) : Math.max(0, sum);
}

// The cost: the average loss over every day.
export function cost(neuron, data) {
  return data.reduce((total, day) => total + loss(neuron, day), 0) / data.length;
}

// How the cost changes when the bias is nudged up by a tiny amount. Positive means raising the bias makes
// things worse.
export function gradient(neuron, data) {
  const nudge = 0.0001;
  return (cost({ ...neuron, bias: neuron.bias + nudge }, data) - cost(neuron, data)) / nudge;
}

// One step of learning: move the bias against the gradient, by the learn rate times the gradient.
export function learn(neuron, data, rate) {
  neuron.bias -= rate * gradient(neuron, data);
}
