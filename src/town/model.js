import { BUILDS, SETTINGS as S, SOURCES } from './rules.js';

export const buildOf = (id) => BUILDS.find((b) => b.id === id);
export const sourceOf = (id) => SOURCES.find((s) => s.id === id);
const coinsFor = (income) => S.coins.find(([below]) => income < below)[1];
/** How long people live, from the share of children who die before age 5. */
export function lifeFor(child) {
  const L = S.lifeByChild; if (child <= L[0][0]) return L[0][1];
  for (let i = 1; i < L.length; i++) if (child <= L[i][0]) { const [a, b] = L[i - 1]; const [c, d] = L[i]; return b + ((d - b) * (child - a)) / (c - a); }
  return L.at(-1)[1];
}
const childRate = (has, power) => S.start.child * (has('water') ? S.child.water : 1) * (has('farm') ? S.child.farm : 1) * (has('clinic') ? (power ? S.child.clinicWithPower : S.child.clinic) : 1) * (has('stoves') ? S.child.stoves : 1);

/** The village before anything is built. */
export function newTown() {
  const { energy, income, child, school } = S.start;
  return { decade: 0, built: {}, source: null, power: false, energy, income, child, life: lifeFor(child), school, coins: coinsFor(income), saved: 0, co2: 0, powerDeaths: 0, smokeDeaths: 0 };
}
/** Nuclear power starts a decade after it is paid for. */
const powerOn = (built, source, decade) => built.power !== undefined && (source !== 'nuclear' || decade > built.power);
export function costOf(id, source) {
  return buildOf(id).cost + (id === 'power' ? sourceOf(source)?.extra ?? 0 : 0) + (id === 'factory' && source === 'hydro' ? 1 : 0);
}
/** Why something cannot be added to this decade's picks: '' when it can. */
export function blocked(town, picks, id, source = town.source) {
  const all = { ...town.built }; for (const p of picks) all[p] ??= town.decade; const b = buildOf(id); const src = town.source ?? source;
  if (all[id] !== undefined) return 'built';
  const lacks = (b.needs ?? []).filter((n) => (n === 'power' ? !powerOn(all, src, town.decade) : all[n] === undefined));
  if (lacks.length) return `Needs ${lacks.map((n) => (n === 'power' ? 'working power' : 'a paved road')).join(' and ')} first`;
  if (id === 'power' && src === 'nuclear' && town.decade === S.decades - 1) return 'Would not be ready in time';
  if (costOf(id, src) + picks.reduce((sum, p) => sum + costOf(p, src), 0) > town.coins) return 'Not enough coins';
  return '';
}
/** Ten years pass: the picks are built, then the town lives with them. Returns the town at the end of the decade. */
export function step(town, picks = [], choice = null) {
  const source = town.source ?? (picks.includes('power') ? choice : null); const built = { ...town.built }; let coins = town.coins;
  const added = []; for (const id of picks) { const why = blocked(town, added, id, source); if (why) throw new Error(`${id}: ${why}`); added.push(id); built[id] = town.decade; coins -= costOf(id, source); }
  const has = (id) => built[id] !== undefined; const power = powerOn(built, source, town.decade); const on = BUILDS.filter((b) => has(b.id) && (b.id !== 'power' || power));
  const energy = S.start.energy + on.reduce((sum, b) => sum + b.energy, 0); const income = town.income * Math.exp(S.growth.base + S.growth.link * Math.log(energy / town.energy)); const child = childRate(has, power);
  const fuel = on.reduce((sum, b) => sum + b.fuel, 0); const electric = power ? on.reduce((sum, b) => sum + b.electric, 0) * S.electricShare : 0; const src = sourceOf(source);
  return {
    decade: town.decade + 1, built, source, power, energy, income, child, life: lifeFor(child), school: town.school + (has('school') ? 1 : 0), coins: coins + (town.decade + 1 < S.decades ? coinsFor(income) : 0),
    saved: town.saved + (S.birthsPerYear * 10 * (S.start.child - child)) / 100,
    co2: town.co2 + 10 * (fuel * S.co2Fuel + electric * (src?.co2 ?? 0)), // tonnes per person since the start
    powerDeaths: (electric * S.people * 10 * (src?.deaths ?? 0)) / 1e6, smokeDeaths: has('stoves') ? 0 : S.smokePerDecade, // both in this decade
  };
}
export function play({ turns, source }) { const out = [newTown()]; for (const picks of turns) out.push(step(out.at(-1), picks, source)); return out; }

/** What is left when every use of coal, oil and gas stops. state: 'keeps', 'part' or 'stops'. */
export function switchOff(town) {
  const has = (id) => town.built[id] !== undefined; const power = town.power && !sourceOf(town.source).fossil; const lost = town.power && !power;
  const state = {}; for (const { id } of BUILDS) if (has(id)) state[id] = { water: 'keeps', school: 'keeps', clinic: lost ? 'part' : 'keeps', farm: 'part', stoves: 'stops', road: 'stops', factory: 'stops', power: power || !town.power ? 'keeps' : 'stops', homes: power ? 'keeps' : 'stops' }[id];
  const energy = S.start.energy + BUILDS.reduce((sum, b) => sum + (has(b.id) && state[b.id] !== 'stops' && !(b.id === 'power' && !power) ? b.energy - b.fuel : 0), 0);
  const child = childRate((id) => has(id) && id !== 'farm' && state[id] !== 'stops', power) * (has('farm') ? S.child.seedsOnly : 1);
  return { state, power, energy, child, life: lifeFor(child), income: town.income * Math.exp(S.growth.link * Math.log(energy / town.energy)), materials: power ? S.newMaterialsWithoutFossil : 0 };
}
/** Warming if a billion people lived like this for 50 years. */
export const warmingFor = (town) => (town.co2 / 1000) * S.warmingPer1000Gt;

const mix = (a, b, f) => (typeof a === 'number' && typeof b === 'number' ? a + (b - a) * f : b);
/**
 * One moment for the screen, a share f (0 to 1) of the way through a decade.
 * grown: how far each thing is built, 0 to 1; the picks go up one after another in the first part of the decade.
 */
export function moment(before, after, f) {
  const out = Object.fromEntries(Object.keys(after).map((k) => [k, mix(before[k], after[k], f)])); const fresh = BUILDS.filter((b) => before.built[b.id] === undefined && after.built[b.id] !== undefined).map((b) => b.id);
  out.grown = Object.fromEntries(BUILDS.map(({ id }) => { const i = fresh.indexOf(id); return [id, i < 0 ? (after.built[id] === undefined ? 0 : 1) : Math.min(1, Math.max(0, (f - (i / fresh.length) * 0.5) / 0.3))]; }));
  out.light = before.power ? 1 : after.power ? out.grown.power : 0; out.year = (before.decade + f * (after.decade - before.decade)) * 10; out.off = 0; return out;
}
export const still = (town) => moment(town, town, 0);
/** A moment while everything fossil winds down, f from 0 (running) to 1 (off). */
export function switchingOff(town, f) {
  const off = switchOff(town); const now = still(town); const to = { ...now, energy: off.energy, child: off.child, life: off.life, income: off.income }; const out = { ...now };
  for (const k of ['energy', 'child', 'life', 'income']) out[k] = mix(now[k], to[k], f);
  out.runs = Object.fromEntries(Object.entries(off.state).map(([id, s]) => [id, 1 - f * (s === 'stops' ? 1 : s === 'part' ? 0.5 : 0)])); out.light = now.light * (off.power ? 1 : 1 - f); out.off = f; out.wealth = now.income; return out;
}
