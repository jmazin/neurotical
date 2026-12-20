// Lesson 5's sigmoid neuron, with a weight on the input. Learning now adjusts the weight and the bias.

// An output at or above this predicts the phone makes it through the day. A sum of 0 gives exactly 0.5.
export const THRESHOLD = 0.5;

// Weight 1 and bias 0 start the neuron exactly where lesson 5's did.
export function createNeuron() {
  return { weight: 1, bias: 0 };
}

// The sum: the input times the weight, plus the bias.
export function computeSum(neuron, input) {
  return input * neuron.weight + neuron.bias;
}

// The sigmoid squashes any sum to between 0 and 1: 0.5 at a sum of 0, near 1 for big sums, near 0 for very
// negative ones.
export function sigmoid(sum) {
  return 1 / (1 + Math.exp(-sum));
}

// The output: how sure the neuron is that the phone makes it.
export function computeOutput(neuron, input) {
  return sigmoid(computeSum(neuron, input));
}

// The prediction: 1 = made it, 0 = died, matching the targets in the training data.
export function predict(output) {
  return output >= THRESHOLD ? 1 : 0;
}

// How many days the neuron predicts correctly.
export function countCorrect(neuron, data) {
  return data.filter(({ input, target }) => predict(computeOutput(neuron, input)) === target).length;
}

// How wrong one day is: the distance from its output to its target, 1 for made it and 0 for died.
export function loss(neuron, { input, target }) {
  return Math.abs(computeOutput(neuron, input) - target);
}

// The cost: the average loss over every day.
export function cost(neuron, data) {
  return data.reduce((total, day) => total + loss(neuron, day), 0) / data.length;
}

// How the cost changes when each number is nudged up by a tiny amount, one at a time.
export function gradients(neuron, data) {
  const nudge = 0.0001;
  const before = cost(neuron, data);
  return {
    weight: (cost({ ...neuron, weight: neuron.weight + nudge }, data) - before) / nudge,
    bias: (cost({ ...neuron, bias: neuron.bias + nudge }, data) - before) / nudge,
  };
}

// One step of learning: move each number against its own gradient, by the learn rate times that gradient.
export function learn(neuron, data, rate) {
  const { weight, bias } = gradients(neuron, data);
  neuron.weight -= rate * weight;
  neuron.bias -= rate * bias;
}
