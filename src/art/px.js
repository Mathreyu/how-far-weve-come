import { PALETTE, rgb } from './palette.js';

const RGB = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, rgb(v)]));
export const GLOW = 128; // alpha value marking pixels that light up in the evening

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A small drawing surface. y runs down from the top, as on paper. */
export class Px {
  constructor(w, h) { this.w = w; this.h = h; this.data = new Uint8Array(w * h * 4); }
  inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  alpha(x, y) { return this.inside(x, y) ? this.data[(y * this.w + x) * 4 + 3] : 0; }
  set(x, y, c, a = 255) {
    x = Math.round(x); y = Math.round(y);
    if (!this.inside(x, y)) return this;
    const q = typeof c === 'string' ? RGB[c] : c; const d = this.data; const i = (y * this.w + x) * 4;
    if (q.length === 3) { d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = a; } else d.set([...q, a], i);
    return this;
  }
  rect(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); return this; }
  disc(cx, cy, r, c, ry = r) {
    for (let y = Math.ceil(-ry); y <= ry; y++) for (let x = Math.ceil(-r); x <= r; x++)
      if ((x * x) / (r * r) + (y * y) / (ry * ry) <= 1) this.set(cx + x, cy + y, c);
    return this;
  }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    return this;
  }
  /** Recolour some already-painted pixels: fn(x, y) returns a colour or nothing. */
  shade(fn) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (this.alpha(x, y) === 255) { const c = fn(x, y); if (c) this.set(x, y, c); }
    return this;
  }
  outline(c) {
    const edge = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (!this.alpha(x, y) && (this.alpha(x - 1, y) || this.alpha(x + 1, y) || this.alpha(x, y - 1) || this.alpha(x, y + 1))) edge.push([x, y]);
    for (const [x, y] of edge) this.set(x, y, c);
    return this;
  }
  blit(src, x0, y0) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const i = (y * src.w + x) * 4;
      if (src.data[i + 3]) this.set(x0 + x, y0 + y, [src.data[i], src.data[i + 1], src.data[i + 2]]);
    }
    return this;
  }
}
