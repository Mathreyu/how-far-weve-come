import { writeFileSync } from 'node:fs';
import { play, switchOff, warmingFor } from '../src/town/model.js';
import { BUILDS, PLANS, RULES, SOURCES } from '../src/town/rules.js';
const n = (v, d = 0) => v.toFixed(d); const usd = (v) => `$${(Math.round(v / 100) * 100).toLocaleString('en-US')}`;
const row = (p) => { const e = play(p).at(-1); const off = switchOff(e); return `| ${p.name} | ${n(e.saved)} | ${n(e.life)} | ${usd(e.income)} | ×${n(e.energy)} | ${n(warmingFor(e), 2)}°C | ${n(off.life)} and ${usd(off.income)} |`; };
const list = (kind) => RULES.filter((r) => r.kind === kind).map((r) => `- **${r.topic}:** ${r.text}${r.sources.length ? ` Sources: ${r.sources.map((s) => `[${s.name}](${s.url})`).join('; ')}.` : ''}`).join('\n');
writeFileSync('TOWN-RULES.md', `# Rules of the town

Generated from \`src/town/\`. Run \`npm run town\` after changing a rule. A village of 1,000 people gets 50 years. Results are illustrative, not a forecast.

## Three ways to play

| Order | Children saved | People live to | Income per person | Energy | Warming if a billion people lived like this for 50 years | If switched off: people live to, income |
|---|---|---|---|---|---|---|
${PLANS.map(row).join('\n')}

At the start people live to 63 and income is $2,800. These examples use gas power.

## What you can build

| Build | Coins | Energy per person | Of which oil or gas burned directly | What it does |
|---|---|---|---|---|
${BUILDS.map((b) => `| ${b.name} | ${b.cost} | ${b.energy} MWh | ${b.fuel} MWh | ${b.gives} |`).join('\n')}

## Power sources

| Source | Extra coins | Deaths per TWh | Tonnes of CO2 per MWh | Notes |
|---|---|---|---|---|
${SOURCES.map((s) => `| ${s.name} | ${s.extra} | ${s.deaths} | ${s.co2} | ${s.note} |`).join('\n')}

## Measured

${list('measured')}

## Judgements

${list('judgement')}
`);
