/** Which era to go to when the walker reaches an edge: 1 = later, -1 = earlier, 0 = stay. */
export function crossing(state, dir, bounds, index, count) {
  if (dir > 0 && state.x >= bounds.max && index < count - 1) return 1;
  if (dir < 0 && state.x <= bounds.min && index > 0) return -1;
  return 0;
}
/** Where the next or previous button leads: a stop, then the edge of the era. */
export function nextTarget(from, dir, stops, bounds) {
  const ahead = stops.map((s) => s.x).filter((x) => (x - from) * dir > 0.1);
  return dir > 0 ? Math.min(...ahead, bounds.max) : Math.max(...ahead, bounds.min);
}
