const SPEED = 3; // world units per second
const MAX_DT = 100; // a hidden tab must not make the walker leap

/** Frame time kept sane: the first frame can report a time just before the page started. */
export const safeDt = (dtMs) => Math.min(MAX_DT, Math.max(0, dtMs));

const FRAME_MS = 1000 / 60;
/**
 * Fast screens (120 Hz and up) would draw the walk more often than the eye needs, at twice the work.
 * True for the frames to leave out, so it draws about 60 times a second and never fewer than the screen allows.
 * sinceDraw: ms since the last drawn frame. tick: ms between the screen's own frames.
 */
export const skipFrame = (sinceDraw, tick) => sinceDraw + tick <= FRAME_MS + 1.5;

export function step(state, dir, dtMs, bounds) {
  if (dir === 0) return { ...state };
  const x = state.x + (dir * SPEED * safeDt(dtMs)) / 1000;
  return { x: Math.min(bounds.max, Math.max(bounds.min, x)), facing: dir };
}
