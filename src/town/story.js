import { warmingFor } from './model.js';
import { BUILDS, SETTINGS as S, SOURCES } from './rules.js';
const list = (names) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');
const cap = (t) => t[0].toUpperCase() + t.slice(1);
export const money = (v) => `$${(Math.round(v / 100) * 100).toLocaleString('en-US')}`;
const some = (v) => (v < 1 ? 'less than 1' : `about ${Math.round(v)}`);
const degrees = (v) => (v < 0.005 ? 'less than 0.01°C' : `about ${v.toFixed(2)}°C`);
const has = (t, id) => t.built[id] !== undefined;
const SHORT = { water: 'clean water', clinic: 'the clinic', farm: 'fertilizer', stoves: 'clean stoves', school: 'the school', road: 'the paved road', power: 'the power station', homes: 'fridges and fans', factory: 'the factory' };
export const nameOf = (id) => SHORT[id];

/** What ten years brought: one line for each thing built, then what changed. */
export function reportOf(before, after) {
  const fresh = BUILDS.filter((b) => !has(before, b.id) && has(after, b.id)); const lines = fresh.map((b) => (b.id === 'power' && !after.power ? 'The nuclear power station is being built. It will be ready in the next 10 years.' : b.done));
  if (!fresh.length) lines.push('The village saved its coins.');
  if (after.power && !before.power && !fresh.some((b) => b.id === 'power')) lines.push('The nuclear power station is ready. The lights come on.');
  if (has(after, 'clinic') && after.power && !(has(before, 'clinic') && before.power)) lines.push('With power, the clinic can keep vaccines cold and work at night.');
  return lines;
}
export function changeOf(before, after) {
  const saved = Math.round(after.saved - before.saved); const parts = [`Income went from ${money(before.income)} to ${money(after.income)} a person`];
  if (after.life - before.life > 0.5) parts.push(`people now live to ${Math.round(after.life)}`);
  return `${list(parts)}.${saved > 0 ? ` ${saved} more ${saved === 1 ? 'child' : 'children'} reached age 5 than in the old village.` : ''}`;
}

/** The ending: a headline and plain sentences about the visitor's own town. */
export function endingOf(town) {
  const n = Object.keys(town.built).length; const start = S.start; const saved = Math.round(town.saved); const src = SOURCES.find((s) => s.id === town.source);
  const title = n >= 7 ? 'Your village became a town.' : n ? 'Life is better than before.' : 'Fifty years passed, and little changed.'; const lines = [];
  lines.push(saved ? `About ${saved} children grew up who would have died in the village as it was.` : 'As many children die young as before.');
  lines.push(`Income rose from ${money(start.income)} to ${money(town.income)} a person${town.energy > 1.05 ? `, using ${Math.round(town.energy)} times as much energy` : ''}.`);
  const missing = ['water', 'farm', 'clinic'].filter((id) => !has(town, id) || town.built[id] > 2);
  if (missing.length && saved < 45) lines.push(`Order matters: ${list(missing.map(nameOf))} came late or never. Built early, health improvements can save about 57 children.`);
  else if (town.income < 12000) lines.push('You put health first. More roads, power and work would have raised income further.');
  else lines.push('Health came early and growth followed, so the town got much of both.');
  const smoke = Math.round(S.smokePerDecade);
  if (town.power) lines.push(`The cost: in the last 10 years, making power from ${src.name.toLowerCase()} is linked to ${some(town.powerDeaths)} ${town.powerDeaths < 1.5 ? 'death' : 'deaths'}. Smoky kitchens in the old village were linked to about ${smoke}.`);
  if (!has(town, 'stoves')) lines.push(`Families still cook over smoky fires, linked to about ${smoke} deaths every 10 years.`);
  lines.push(`If a billion people lived like this for 50 years, the world would be ${degrees(warmingFor(town))} warmer.`);
  return { title, lines };
}

/** What happens when everything that runs on coal, oil or gas stops at once. */
export function offOf(town, off) {
  const which = (s) => BUILDS.filter((b) => off.state[b.id] === s).map((b) => ({ road: 'traffic on the road', farm: 'the harvest' })[b.id] ?? nameOf(b.id)); const [stops, part, keeps] = ['stops', 'part', 'keeps'].map(which); const lines = [];
  if (!stops.length && !part.length) return { title: 'Very little changes.', lines: ['Nothing you built runs on coal, oil or gas.'] };
  if (stops.length) lines.push(`Stops: ${list(stops)}.`); if (part.length) lines.push(`Works less well: ${list(part)}.`); if (keeps.length) lines.push(`Keeps going: ${list(keeps)}.`);
  lines.push(`Income falls from ${money(town.income)} to ${money(off.income)}, and people live to ${Math.round(off.life)} instead of ${Math.round(town.life)}.`);
  lines.push(`New things are harder to get too. Most plastic starts as oil or gas, and most steel is made with coal. ${off.materials ? `With power, about ${off.materials}% of today’s new plastic and steel could still be made.` : 'The rest needs electricity, which has also stopped.'}`);
  lines.push('This is a switch-off with nothing ready to replace it. It shows how much work these fuels do today, and why replacements need to come first.');
  return { title: off.power ? 'The lights stay on, but much else stops.' : cap(town.power ? 'the lights go out, and much of the town stops.' : 'some of what you built stops.'), lines };
}
