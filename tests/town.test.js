import { describe, it, expect } from 'vitest';
import { runTown, PRESETS } from '../src/town/model.js';
import { RULES, SETTINGS } from '../src/town/rules.js';
const NEEDS = ['power', 'heat', 'move', 'food'];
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
