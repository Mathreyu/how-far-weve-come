import { writeFileSync } from 'node:fs';
import { RULES } from '../src/town/rules.js';
import { PRESETS, runTown } from '../src/town/model.js';
const n = (v, d = 0) => v.toFixed(d);
const row = (p) => { const r = runTown(p.choices); const w = r.worst; const e = r.end; return `| ${p.name} | ${n(w.power)} / ${n(w.heat)} / ${n(w.move)} / ${n(w.food)} | ${n(w.health)}, then ${n(e.health)} | ${n(e.pollution)}% | ${n(e.warming, 1)}°C | ${n(e.transitionCost, 1)}% | ${n(e.climateCost.low, 1)}% to ${n(e.climateCost.high)}% |`; };
const list = (kind) => RULES.filter((r) => r.kind === kind).map((r) => `- **${r.topic}:** ${r.text}${r.sources.length ? ` Sources: ${r.sources.map((s) => `[${s.name}](${s.url})`).join('; ')}.` : ''}`).join('\n');
writeFileSync('TOWN-RULES.md', `# Rules of the town

Generated from \`src/town/\`. Run \`npm run town\` after changing a rule. Results are illustrative, not a forecast.

## What the four ready-made choices do

| Choice | Hardest year: power / heat / travel / food met (%) | Health, hardest year and after 60 years (today = 100) | Fossil air pollution left | Warming after 60 years | Cost of switching (share of income) | Cost of further warming (share of income) |
|---|---|---|---|---|---|---|
${PRESETS.map(row).join('\n')}

Warming assumes the whole world makes the same choice. "Steady transition" cuts 90% over 60 years, with replacements arriving at twice the world's pace today. "Rushed" cuts 90% in 10 years at the front-runners' pace.

## Measured

${list('measured')}

## Judgements

${list('judgement')}
`);
