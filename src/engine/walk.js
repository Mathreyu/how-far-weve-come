const SPEED = 3; // world units per second
const MAX_DT = 100; // a hidden tab must not make the walker leap

/** Frame time kept sane: the first frame can report a time just before the page started. */
export const safeDt = (dtMs) => Math.min(MAX_DT, Math.max(0, dtMs));

export function step(state, dir, dtMs, bounds) {
  if (dir === 0) return { ...state };
  const x = state.x + (dir * SPEED * safeDt(dtMs)) / 1000;
  return { x: Math.min(bounds.max, Math.max(bounds.min, x)), facing: dir };
}
