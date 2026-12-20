// The same neuron as lesson 2: the sum is the battery level plus the bias, and the step turns it into a
// prediction. This lesson adds a way to measure how wrong it is.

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
