import { SETTINGS } from './rules.js';
const NEEDS = { power: ['Power', 'The lights go out in some homes: there is less power than the town needs.', 'There is enough power for everyone again.'],
  heat: ['Heat', 'Some homes are colder: heating is short.', 'Every home is warm again.'],
  move: ['Travel', 'Fewer cars and lorries are moving: there is not enough fuel or charging yet.', 'The roads are busy again.'],
  food: ['Food', 'Harvests shrink: there is less fertilizer, or less fuel to bring food in.', 'The fields and shops are full again.'],
  materials: ['Materials', 'New plastic, medical supplies and steel run short: they are made from oil and coal.', 'There is enough new plastic and steel again.'] };
export const NEED_NAMES = Object.fromEntries(Object.entries(NEEDS).map(([k, [name]]) => [k, name]));
const list = (names) => names.map((n, i) => (i ? n.toLowerCase() : n)).join(', ').replace(/, ([^,]*)$/, ' and $1');
const FULL = 98; // percent met that counts as "enough"

/** What happens, in order: [{ year, text }]. The first line is always at year 0. */
export function storyOf(run, { cut, years }) {
  const total = cut.coal + cut.oil + cut.gas; const out = [];
  out.push({ year: 0, text: !total ? 'The town keeps its coal, oil and gas. Everything runs as it does today.' : years ? 'Coal, oil and gas start to shrink, and replacements start to grow.' : 'The chosen fuels stop at once. Only what is already low-carbon, and any fuel you kept, still runs.' });
  const downs = [];
  for (const [k, [name, down, up]] of Object.entries(NEEDS)) {
    let short = false;
    for (const y of run.years) { if (!short && y[k] < FULL) { short = true; downs.push({ year: y.year, name, text: down }); } else if (short && y[k] >= FULL) { short = false; out.push({ year: y.year, text: up }); } }
  }
  // shortages that start together are told together
  for (const year of new Set(downs.map((d) => d.year))) { const now = downs.filter((d) => d.year === year); if (now.length < 3) out.push(...now.map(({ text }) => ({ year, text }))); else out.push({ year, text: `${list(now.map((d) => d.name))} all run short, because the replacements are not ready yet.` }); }
  for (const [k, text] of [['power', 'Three quarters of the town’s power is now low-carbon.'], ['heat', 'Half of the heat is now low-carbon.'], ['move', 'Half of all travel no longer needs oil or gas.'], ['materials', 'Half of new plastic and steel is now made without new oil or coal.']]) { const y = run.years.find((v) => v.clean[k] >= (k === 'power' ? 75 : 50)); if (y) out.push({ year: y.year, text }); }
  const half = run.years.find((y) => y.pollution <= 50); if (half) out.push({ year: half.year, text: 'Air pollution from fossil fuels is down by half.' });
  if (total && years > 0 && years < SETTINGS.length) out.push({ year: years, text: 'The cuts you chose are complete. Replacements keep growing where they are needed.' });
  if (!total) out.push({ year: 30, text: 'Nothing has run short. The air is no cleaner, and the world is warmer.' });
  return out.map((e, i) => ({ ...e, i })).sort((a, b) => a.year - b.year || a.i - b.i).map(({ year, text }) => ({ year, text }));
}

/** The ending: a headline and plain sentences about the visitor's own run. */
export function endingOf(run, { cut }) {
  const keys = Object.keys(NEEDS); const total = cut.coal + cut.oil + cut.gas; const { worst, end } = run;
  const shortNow = keys.filter((k) => end[k] < FULL); const shortEver = keys.filter((k) => worst[k] < FULL); const names = (l) => l.map((k) => NEED_NAMES[k].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const title = !total ? 'Nothing ran short, and nothing got cleaner.' : shortNow.length ? 'After 60 years, replacements still had not caught up.' : shortEver.length ? 'It worked in the end, after some hard years.' : 'Your town changed, and nothing ran short.';
  const lines = [];
  if (shortNow.length) { const before = shortEver.filter((k) => !shortNow.includes(k)); lines.push(`Still short after 60 years: ${names(shortNow)}.${before.length ? ` Short for a time, then back to normal: ${names(before)}.` : ''}`); }
  else if (shortEver.length) lines.push(`Short along the way: ${names(shortEver)}. The replacements arrived later than the cuts.`);
  else if (total) lines.push('The replacements kept up with the cuts, so homes, farms and roads kept going.');
  else lines.push('Fossil fuels kept every service running. That is the good they do today.');
  lines.push(end.pollution < 0.5 ? 'There is no air pollution from fossil fuels any more.' : end.pollution < 99.5 ? `Air pollution from fossil fuels fell to ${Math.round(end.pollution)}% of today’s.` : 'Air pollution from fossil fuels stayed the same.');
  lines.push(`If the whole world did the same, it would be ${end.warming.toFixed(1)}°C warmer than in the late 1800s, compared with ${SETTINGS.warmingNow.toFixed(1)}°C today.`);
  const money = (v) => (v < 0.1 ? 'almost 0' : v < 1 ? v.toFixed(1) : String(Math.round(v)));
  lines.push(`Cost of switching: ${end.transitionCost ? `about ${end.transitionCost.toFixed(1)}% of income` : 'none'}. Cost of the extra warming: somewhere between ${money(end.climateCost.low)}% and ${money(end.climateCost.high)}%, because experts disagree widely.`);
  return { title, lines };
}
