// Records a run ten times a second and plays it back as a see-through rider.
import { clamp, lerp } from './track.js';
const RATE = 10;
// what gets saved, and how finely
const FIELDS = [['s', 100], ['d', 100], ['v', 10], ['psi', 1000], ['lean', 100], ['steer', 100], ['tuck', 100], ['slide', 100], ['slideDir', 1], ['push', 100], ['brake', 100], ['crashed', 100]];
const N = FIELDS.length;

export function recorder() {
  const data = [];
  return {
    data,
    add(q) { while (data.length / N <= q.time * RATE) for (const [k, m] of FIELDS) data.push(Math.round(q[k] * m)); },
    done(q) { return { time: q.time, data }; },
  };
}
export const valid = g => !!g && g.time > 0 && Array.isArray(g.data) && g.data.length >= 2 * N && g.data.length % N === 0;

export function ghostAt(g, time, out = {}) {
  const last = g.data.length / N - 1, f = clamp(time * RATE, 0, last), i = Math.min(last - 1, Math.floor(f)), t = f - i;
  FIELDS.forEach(([k, m], j) => {
    const a = g.data[i * N + j], b = g.data[(i + 1) * N + j];
    out[k] = (k === 'slideDir' || k === 'crashed' ? a : lerp(a, b, t)) / m;
  });
  return out;
}
// when the ghost was at this point of the road
export function ghostTime(g, s) {
  let lo = 0, hi = g.data.length / N - 1; const at = i => g.data[i * N] / FIELDS[0][1];
  if (s >= at(hi)) return g.time;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at(m) <= s) lo = m; else hi = m; }
  return (lo + clamp((s - at(lo)) / Math.max(.01, at(hi) - at(lo)), 0, 1)) / RATE;
}
