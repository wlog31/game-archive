export const practice = root => root.dataset.mode === 'practice';
export function report(root, outcome, score=0) {
  root.dispatchEvent(new CustomEvent('arcade:finish', {detail:{outcome,score:Number.isFinite(score)?Math.max(0,score):0}}));
}
