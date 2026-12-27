import { readFileSync, writeFileSync } from 'node:fs';
import { BETWEEN, FIGURE_SOURCES } from '../src/data/between.js';
const facts = JSON.parse(readFileSync('src/data/facts.json', 'utf8'));
const chapters = { 1: 'How we got here', 2: 'The good news', 3: "What it's made of", 4: 'Your town' };
const how = { data: 'Calculated from the published data', page: 'Read on the source page', excerpt: 'Seen only in search excerpts, and not shown on the site yet' };
let out = `# Fact sheet

Generated from \`src/data/facts.json\`. Edit that file, then run \`npm run facts\`.

**How each fact was checked**
${Object.entries(how).map(([k, v]) => `- **${k}**: ${v}`).join('\n')}
`;
for (const [n, title] of Object.entries(chapters)) {
  out += `\n## Chapter ${n}: ${title}\n`;
  for (const f of facts.filter((x) => x.chapter === +n)) {
    out += `\n### ${f.claim}\n- **Figure:** ${f.value} (${f.year}; ${f.region})\n- **The catch:** ${f.catch}\n- **Use:** ${f.role}\n- **Checked:** ${f.checkedBy}\n- **Sources:** ${f.sources.map((s) => `[${s.name}](${s.url})`).join('; ')}\n`;
  }
}
out += `\n## World figures between the eras\n\nIncome is economic output per person, in 2011 dollars adjusted for prices. Figures before 1950 are estimates. Sources: ${FIGURE_SOURCES.map(([n, u]) => `[${n}](${u})`).join(', ')}.\n`;
const cell = ([value, year]) => (year ? `${value} (${year})` : value);
for (const b of BETWEEN) out += `\n### ${b.title}\n\n| World | ${b.columns.join(' | ')} |\n|---|---|---|\n${b.rows.map((r) => `| ${r.label} | ${cell(r.from)} | ${cell(r.to)} |`).join('\n')}\n`;

writeFileSync('FACT-SHEET.md', out);
