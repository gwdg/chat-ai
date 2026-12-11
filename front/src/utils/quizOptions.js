// Shuffle a quiz question's answer options without losing the answer mapping.
//
// `optionOrder[displayIndex]` is the original option index, so the feedback
// service can keep storing the original indexes even though the learner sees a
// randomized order.

const isPermutation = (order, length) =>
  Array.isArray(order) &&
  order.length === length &&
  new Set(order).size === length &&
  order.every(
    (value) =>
      Number.isInteger(value) && value >= 0 && value < length,
  );

export function shuffleQuizOptions(question, optionOrder = null) {
  if (!question || !Array.isArray(question.answers) || question.answers.length < 2) {
    return question;
  }
  const count = question.answers.length;
  let order = optionOrder;
  if (!isPermutation(order, count)) {
    order = question.answers.map((_, index) => index);
    for (let index = order.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [order[index], order[other]] = [order[other], order[index]];
    }
  }
  const remap = new Map(order.map((original, shown) => [original, shown]));
  const correct = (question.correct || [])
    .map((index) => remap.get(index))
    .filter((index) => Number.isInteger(index))
    .sort((a, b) => a - b);
  return {
    ...question,
    answers: order.map((index) => question.answers[index]),
    correct,
    optionOrder: order,
  };
}

/** The selected shown indexes in the question's original option order. */
export function originalSelection(question, selection) {
  const order = question?.optionOrder;
  if (!Array.isArray(order)) return Array.isArray(selection) ? selection : [];
  return (Array.isArray(selection) ? selection : []).map(
    (index) => order[index] ?? index,
  );
}
