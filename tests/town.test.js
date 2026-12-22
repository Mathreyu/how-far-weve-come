import { describe, it, expect } from 'vitest';
import { runTown, yearAt, PRESETS } from '../src/town/model.js';
import { RULES, SETTINGS } from '../src/town/rules.js';
import { endingOf, storyOf } from '../src/town/story.js';
const NEEDS = ['power', 'heat', 'move', 'food', 'materials'];
const preset = (id) => runTown(PRESETS.find((p) => p.id === id).choices);
const all = (v) => ({ coal: v, oil: v, gas: v });
const worst = (r) => Math.min(...NEEDS.map((n) => r.worst[n]));

describe('town model: fairness rules', () => {
  it('changing nothing keeps every service, but warming and air pollution go on', () => {
    const r = preset('nothing');
    expect(worst(r)).toBe(100);
    expect(r.end.pollution).toBeCloseTo(100, 6);
    expect(r.end.warming).toBeGreaterThan(preset('steady').end.warming + 0.3);
    expect(r.end.climateCost.high).toBeGreaterThan(r.end.climateCost.low);
  });
  it('cutting faster than replacements arrive causes shortages', () => {
    expect(worst(preset('rushed'))).toBeLessThan(70);
    expect(worst(preset('tonight'))).toBeLessThan(worst(preset('rushed')));
  });
  it('a well-paced change succeeds: nothing runs short, air is cleaner, warming is lower', () => {
    const r = preset('steady');
    expect(worst(r)).toBeGreaterThanOrEqual(99);
    expect(r.end.health).toBeGreaterThan(100);
    expect(r.end.pollution).toBeLessThan(20);
    expect(r.end.transitionCost).toBeGreaterThan(0);
  });
  it('never gives a free win: every preset has a downside', () => {
    for (const p of PRESETS) { const r = runTown(p.choices); expect(worst(r) < 99 || r.end.transitionCost > 0 || r.end.warming > 2).toBe(true); }
  });
});

describe('town model: behaviour', () => {
  it('more time and faster replacements never make a shortage worse', () => {
    for (const cut of [25, 50, 90, 100]) for (const pace of ['slow', 'steady', 'fast']) {
      const w = [0, 10, 30, 60].map((years) => worst(runTown({ cut: all(cut), years, pace })));
      expect(w).toEqual([...w].sort((a, b) => a - b));
    }
    for (const years of [0, 10, 30, 60]) { const w = ['slow', 'steady', 'fast'].map((pace) => worst(runTown({ cut: all(100), years, pace }))); expect(w).toEqual([...w].sort((a, b) => a - b)); }
  });
  it('cutting more never adds warming, and cutting coal cleans the air more than cutting gas', () => {
    const w = [0, 25, 50, 75, 100].map((c) => runTown({ cut: all(c), years: 30, pace: 'steady' }).end.warming);
    expect(w).toEqual([...w].sort((a, b) => b - a));
    const only = (f) => runTown({ cut: { ...all(0), [f]: 100 }, years: 30, pace: 'steady' }).end.pollution;
    expect(only('coal')).toBeLessThan(only('gas'));
  });
  it('stays within bounds for every choice', () => {
    for (const coal of [0, 50, 100]) for (const oil of [0, 50, 100]) for (const gas of [0, 50, 100]) for (const years of [0, 10, 30, 60]) for (const pace of ['slow', 'steady', 'fast']) {
      const r = runTown({ cut: { coal, oil, gas }, years, pace });
      expect(r.years).toHaveLength(SETTINGS.length + 1);
      for (const y of r.years) { for (const n of NEEDS) { expect(y[n]).toBeGreaterThanOrEqual(0); expect(y[n]).toBeLessThanOrEqual(100.001); } expect(Number.isFinite(y.warming + y.health + y.transitionCost)).toBe(true); }
    }
  });
  it('today adds up: each need is met in full by its sources', () => {
    for (const mix of Object.values(SETTINGS.mix)) expect(Object.values(mix).reduce((a, b) => a + b, 0)).toBeCloseTo(100, 5);
  });
  it('every rule says whether it is measured or a judgement, and measured ones have a source', () => {
    for (const r of RULES) { expect(['measured', 'judgement']).toContain(r.kind); expect(r.text).toBeTruthy(); if (r.kind === 'measured') expect(r.sources.length).toBeGreaterThan(0); }
  });
});

describe('town model: fossil fuels as raw material', () => {
  const S = SETTINGS;
  it('uses no more of a fuel than the plan leaves', () => {
    for (const cut of [0, 30, 60, 90, 95, 100]) for (const years of [0, 10, 30, 60]) for (const pace of ['slow', 'steady', 'fast']) for (const y of runTown({ cut: all(cut), years, pace }).years) {
      for (const [f, goods, level] of [['oil', 'plastics', y.plastics], ['coal', 'steel', y.steel]]) {
        const raw = S.raw[f] / 100; const swapped = Math.min((S.pace[pace][goods] * y.year) / S.mix[goods][f], 1 - y.left[f]); const clean = (S.mix[goods].other + S.mix[goods][f] * swapped) * (y.power / 100);
        expect(((level - clean) / S.mix[goods][f]) * raw + y.burn[f] * (1 - raw)).toBeLessThanOrEqual(y.left[f] + 1e-9);
      }
    }
  });
  it('switching off overnight stops almost all new plastic and most new steel', () => { const y = preset('tonight').years[0]; expect(y.plastics).toBeLessThan(10); expect(y.steel).toBeLessThan(30); expect(y.materials).toBeCloseTo((y.plastics + y.steel) / 2, 6); });
  it('cutting only oil hits plastic, cutting only coal hits steel', () => { const only = (f) => runTown({ cut: { ...all(0), [f]: 100 }, years: 0, pace: 'slow' }).years[0]; expect(only('oil').steel).toBeGreaterThan(only('oil').plastics + 50); expect(only('coal').plastics).toBeGreaterThan(only('coal').steel + 30); });
  it('materials get fuel before cars and heating do', () => { const y = runTown({ cut: all(80), years: 0, pace: 'slow' }).years[0]; expect(y.plastics).toBeGreaterThan(90); expect(y.move).toBeLessThan(20); });
  it('shortages of supplies lower health', () => { const y = preset('rushed').years[60]; expect(y.materials).toBeGreaterThan(98); const t = preset('tonight').years[60]; expect(t.health).toBeLessThan(108 - 0.09 * (100 - t.materials)); });
});

describe('town model: story and moments in between', () => {
  const plans = []; for (const v of [0, 30, 100]) for (const years of [0, 10, 60]) for (const pace of ['slow', 'fast']) plans.push({ cut: { coal: v, oil: 50, gas: v }, years, pace });
  plans.push(...PRESETS.map((p) => p.choices));
  it('every plan tells a story in order, starting at year 0, and has an ending', () => {
    for (const c of plans) { const run = runTown(c); const s = storyOf(run, c); expect(s[0].year).toBe(0); expect(s.map((e) => e.year)).toEqual(s.map((e) => e.year).sort((a, b) => a - b)); const e = endingOf(run, c); expect(e.title && e.lines.length >= 4).toBeTruthy(); expect(JSON.stringify([s, e])).not.toMatch(/undefined|NaN/); }
  });
  it('the ending matches the numbers', () => {
    const end = (id) => endingOf(preset(id), PRESETS.find((p) => p.id === id).choices).title;
    expect(end('steady')).toContain('nothing ran short'); expect(end('rushed')).toContain('hard years'); expect(end('nothing')).toContain('nothing got cleaner');
    const slow = { cut: all(100), years: 60, pace: 'slow' }; expect(endingOf(runTown(slow), slow).title).toContain('not caught up');
  });
  it('moments between years stay between them', () => {
    const r = preset('rushed'); expect(yearAt(r, 4)).toEqual(r.years[4]); expect(yearAt(r, 4.5).heat).toBeCloseTo((r.years[4].heat + r.years[5].heat) / 2, 6); expect(yearAt(r, 99)).toEqual(r.years[60]); expect(yearAt(r, -1)).toEqual(r.years[0]);
  });
  it('clean energy plus the fuel left covers what is met', () => { for (const c of plans) for (const y of runTown(c).years) for (const n of ['power', 'heat', 'move']) { const fuel = ['coal', 'oil', 'gas'].reduce((s, f) => s + SETTINGS.mix[n][f] * y.burn[f], 0); expect(y.clean[n] + fuel).toBeCloseTo(y[n], 6); } });
});
