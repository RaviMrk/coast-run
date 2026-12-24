// node test/drive.mjs [seed]: full races, printing where and why riders crash
import { buildTrack, mulberry } from '../src/track.js';
import { newRide, stepTraffic, autopilot } from '../src/physics.js';
import { makeRivals, stepRace, place } from '../src/race.js';
const track = buildTrack(), DT = 1 / 120;
for (const seed of process.argv[2] ? [+process.argv[2]] : [1, 2, 3, 4, 5, 6, 7, 8]) {
  const rand = mulberry(seed), q = newRide(track), rivals = makeRivals(track, rand), cars = [], all = [q, ...rivals], why = [];
  for (let t = 0; t < 300 && all.some(r => !r.finished); t += DT) {
    stepTraffic(cars, q, DT, track, rand);
    const n = all.map(r => r.crashes), was = all.map(r => ({ v: r.v, d: r.d, psi: r.psi }));
    stepRace(q, rivals, autopilot(q, track, cars, all), DT, track, cars);
    all.forEach((r, i) => {
      if (r.crashes === n[i]) return;
      const c = cars.find(c => Math.abs(c.s - r.s) < 3.2 && Math.abs(c.d - r.d) < 1.5);
      why.push(`${r.name ?? 'you'}@${r.s | 0}:${c ? (c.v < 0 ? 'oncoming' : 'slowcar') : r.d < 0 ? 'rail' : 'bank'} v${was[i].v.toFixed(0)} d${was[i].d.toFixed(1)}`);
    });
  }
  console.log(seed, `place ${place(q, rivals)} time ${q.time.toFixed(0)} score ${q.score} crashes ${all.map(r => r.crashes)}`); if (process.argv[2] || why.length > 5) console.log('   ', why.join(', '));
}
