import { describe, it, expect } from 'vitest';
import { blocked, costOf, lifeFor, moment, newTown, play, step, still, switchOff, warmingFor } from '../src/town/model.js';
import { BUILDS, PLANS, RULES, SETTINGS as S, SOURCES } from '../src/town/rules.js';
const plan = (id) => play(PLANS.find((p) => p.id === id)).at(-1);
/** Every way to spend coins whenever possible, as in the approved rules. */
function everyGame(source) {
  const ends = []; const walk = (t) => { if (t.decade === S.decades) return ends.push(t); const sets = new Map(); const grow = (picks) => { const more = BUILDS.filter((b) => !blocked(t, picks, b.id, source)); if (!more.length) sets.set([...picks].sort().join(), picks); for (const b of more) grow([...picks, b.id]); }; grow([]); for (const p of sets.values()) walk(step(t, p, source)); };
  walk(newTown()); return ends;
}
describe('town: the approved results', () => {
  it('growth first is richest, health first saves most children', () => {
    const g = plan('growth'); const h = plan('health'); const o = plan('only');
    expect([g, h, o].map((t) => Math.round(t.saved))).toEqual([14, 57, 54]);
    expect(g.income).toBeCloseTo(19043, -1); expect(h.income).toBeCloseTo(15595, -1); expect(o.income).toBeCloseTo(7636, -1);
    expect(g.life).toBeCloseTo(73.1, 0); expect(warmingFor(h)).toBeLessThan(0.1);
  });
  it('every game improves the village, and the order matters', () => {
    const ends = everyGame('gas'); expect(ends.length).toBeGreaterThan(400);
    for (const t of ends) { expect(t.income).toBeGreaterThan(S.start.income * 2); expect(t.saved).toBeGreaterThan(5); expect(t.life).toBeGreaterThanOrEqual(newTown().life); expect(t.coins).toBeGreaterThanOrEqual(0); }
    const saved = ends.map((t) => t.saved); expect(Math.max(...saved)).toBeGreaterThan(Math.min(...saved) * 3); expect(ends.some((t) => Object.keys(t.built).length < 9)).toBe(true);
  });
});
describe('town: rules of play', () => {
  it('building nothing changes almost nothing', () => { const t = play({ turns: [[], [], [], [], []] }).at(-1); expect(t.life).toBe(newTown().life); expect(t.saved).toBe(0); expect(t.energy).toBe(1); expect(t.income).toBeLessThan(4100); expect(t.coins).toBe(10); });
  it('coins, order and one power source are respected', () => {
    const t = newTown(); expect(blocked(t, [], 'factory')).toContain('Needs'); expect(blocked(t, [], 'homes')).toContain('power'); expect(blocked(t, [], 'power', 'gas')).toBe('Not enough coins'); expect(blocked(t, ['clinic'], 'water')).toBe('Not enough coins'); expect(() => step(t, ['clinic', 'water'])).toThrow(); expect(blocked(t, ['water'], 'water')).toBe('built');
  });
  it('energy raises income only: life and schooling come from what is built', () => { const t = play({ turns: [['road'], ['power'], [], [], []], source: 'gas' }).at(-1); expect(t.income).toBeGreaterThan(8000); expect(t.life).toBe(newTown().life); expect(t.school).toBe(S.start.school); });
  it('power sources differ in cost, timing and harm, not in benefit', () => {
    const run = (s) => play({ turns: [[], ['power'], [], [], []], source: s }); const [coal, gas, hydro, nuclear, wind] = SOURCES.map((s) => run(s.id));
    expect(nuclear[2].power).toBe(false); expect(nuclear[3].power).toBe(true); for (const r of [gas, hydro, wind]) expect(r.at(-1).income).toBeCloseTo(coal.at(-1).income, 6); expect(coal.at(-1).powerDeaths).toBeGreaterThan(gas.at(-1).powerDeaths * 5); expect(coal.at(-1).co2).toBeGreaterThan(gas.at(-1).co2); expect(wind.at(-1).co2).toBeLessThan(gas.at(-1).co2 / 10);
    expect(costOf('power', 'wind')).toBe(4); expect(costOf('factory', 'hydro')).toBe(4); expect(costOf('factory', 'gas')).toBe(3); const late = play({ turns: [[], [], [], []], source: 'gas' }).at(-1); expect(blocked(late, [], 'power', 'nuclear')).toContain('ready');
  });
  it('kitchen smoke does far more harm than even a coal power station', () => { const t = play({ ...PLANS[0], source: 'coal' }).at(-1); expect(t.powerDeaths).toBeLessThan(S.smokePerDecade / 5); expect(t.powerDeaths).toBeGreaterThan(0.5); });
  it('people live longer where more children survive', () => { let last = 99; for (let c = 0; c < 12; c += 0.1) { const l = lifeFor(c); expect(l).toBeLessThanOrEqual(last); last = l; } });
});
describe('town: switching off', () => {
  it('takes back most of the gains, less so with clean power, never below the start', () => {
    for (const s of SOURCES) { const plan = s.id === 'hydro' || s.extra ? { turns: [['road'], [], ['power'], ['clinic', 'water'], ['farm', 'stoves', 'homes']], source: s.id } : { ...PLANS[0], source: s.id }; const t = play(plan).at(-1); const off = switchOff(t); expect(off.income).toBeLessThan(t.income); expect(off.child).toBeGreaterThan(t.child); expect(off.child).toBeLessThan(S.start.child); expect(off.energy).toBeGreaterThanOrEqual(1); expect(off.state.road).toBe('stops'); expect(off.state.power).toBe(s.fossil ? 'stops' : 'keeps'); expect(off.materials).toBe(s.fossil ? 0 : 20); }
  });
  it('a village that built nothing has nothing to lose', () => { const t = play({ turns: [[], [], [], [], []] }).at(-1); const off = switchOff(t); expect(off.state).toEqual({}); expect(off.income).toBeCloseTo(t.income, 6); });
});
describe('town: moments and rules', () => {
  it('a decade starts and ends where it should, and buildings only grow', () => { const a = newTown(); const b = step(a, ['water', 'farm']); expect(moment(a, b, 0).income).toBe(a.income); expect(moment(a, b, 1).income).toBeCloseTo(b.income, 6); let last = -1; for (let f = 0; f <= 1.001; f += 0.05) { const m = moment(a, b, Math.min(1, f)); const g = m.grown.water + m.grown.farm; expect(g).toBeGreaterThanOrEqual(last); last = g; } expect(last).toBe(2); expect(still(b).grown.water).toBe(1); expect(still(b).grown.road).toBe(0); });
  it('every rule says whether it is measured or a judgement, and measured ones have a source', () => { for (const r of RULES) { expect(['measured', 'judgement']).toContain(r.kind); if (r.kind === 'measured') expect(r.sources.length).toBeGreaterThan(0); } });
});
