/**
 * What can be heard in each place. Everything here is on the screen: the sound of a thing grows as you walk up to it.
 * hear(id, view) returns { levels, notes }: levels from 0 to 1 for each sound in synth.js.
 * view: { x, along, rain, movers, part, town }. x: the walker. along: 0 to 1 through the place, which is also its time of day.
 * movers: things that move, { train, tractor, cars: [], chops }. part(key): how much of a chapter 3 object is running. town: the moment shown in chapter 4.
 */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
/** 1 beside something, fading to 0 at `reach` metres away. */
export const near = (x, at, reach) => clamp01(1 - Math.abs(x - at) / reach) ** 1.5;
const cars = (x, list = [], reach = 15) => clamp01(list.reduce((sum, at) => sum + near(x, at, reach), 0));
const evening = (along, from = 0.7) => clamp01((along - from) / (1 - from));
const CROWD = [10.8, 21, 32.4, 40.6, 50.2, 61, 70.4, 77.6];
const PLACE = (i) => 17 + i * 10.7 + 3.1; // where chapter 3's places stand, as in madeOf.js

const HEAR = {
  1800: ({ x, rain, movers }) => ({ wind: 0.8, rain, stream: near(x, 19.7, 11), fire: near(x, 42.6, 9), crows: 0.6, sheep: Math.max(near(x, 1.3, 9), near(x, 21.5, 9), near(x, 44.4, 9)) * 0.8, axe: near(x, 36.9, 10), bell: near(x, 13.4, 12), chops: movers.chops }),
  1900: ({ x, movers }) => ({ wind: 0.3, birds: 0.12, works: near(x, 21.4, 16), train: near(x, movers.train ?? 999, 26) }),
  1970: ({ x, along, movers }) => ({ wind: 0.25, leaves: near(x, 25, 14), birds: 0.8 * (1 - evening(along) * 0.6), tractor: near(x, movers.tractor ?? 999, 15), cars: cars(x, movers.cars) }),
  today: ({ x, along, movers }) => ({ wind: 0.2, leaves: 0.3, birds: 0.8 * (1 - evening(along)), crickets: evening(along) * 0.7, hum: 0.25 + 0.4 * near(x, 37.6, 8), cars: cars(x, movers.cars) }),
  'good-news': ({ x, along }) => ({ wind: 0.2, leaves: 0.35, birds: 0.8 * (1 - evening(along)), crickets: evening(along) * 0.6, crowd: 0.25 + 0.6 * Math.max(...CROWD.map((at) => near(x, at, 6))) }),
  'made-of': ({ x, along, part }) => ({
    wind: 0.2, leaves: 0.25, birds: 0.6 * (1 - evening(along)), crickets: evening(along) * 0.6,
    tractor: 0.8 * near(x, PLACE(0), 8) * part('ammonia-gas/tractor'), furnace: Math.max(near(x, PLACE(1), 8) * part('steel-coal/furnace'), 0.8 * near(x, PLACE(2), 8) * part('cement/kiln')),
    gas: near(x, PLACE(3), 7) * part('clean-cooking/stove'), hum: Math.max(near(x, PLACE(4), 7) * part('plastics-oil/fridge'), 0.8 * near(x, PLACE(5), 8) * part('hospital/power')), cars: 0.6 * near(x, PLACE(5), 8) * part('hospital/ambulance'),
  }),
  'your-town': ({ town }) => {
    if (!town) return { wind: 0.4, birds: 0.4 };
    const runs = (id) => (town.grown[id] ?? 0) * (town.runs?.[id] ?? 1); const wealth = clamp01(((town.off ? town.wealth : town.income) - 3500) / 12000); const by = (id) => (town.source === id ? town.light : 0);
    return {
      wind: 0.35, leaves: 0.25, birds: 0.65, crickets: 0.25, fire: 0.45 * (1 - runs('stoves')), sheep: 0,
      cars: town.grown.road > 0.98 ? runs('road') * (0.25 + 0.5 * wealth) : 0, tractor: town.grown.farm > 0.9 ? 0.4 * runs('farm') * ((town.runs?.farm ?? 1) > 0.7 ? 1 : 0) : 0, works: 0.55 * runs('factory'),
      hum: 0.45 * town.light, furnace: 0.45 * by('coal') + 0.25 * by('gas'), gush: 0.6 * by('hydro'), blades: 0.6 * by('wind'),
    };
  },
};
export function hear(id, view) { const { chops, ...levels } = HEAR[id]?.({ movers: {}, part: () => 1, rain: 0, along: 0, x: 0, ...view }) ?? {}; return { levels, chops }; }

/**
 * Slow, quiet music made as it plays. chords: notes as MIDI numbers, one chord a bar. scale: notes for the plucked tune.
 * pace: seconds in a bar. busy: how often a note is plucked, 0 to 1. bright: tone of the pad, in hertz.
 */
export const MOODS = {
  1800: { chords: [[50, 57, 62, 65], [46, 53, 58, 65], [48, 55, 60, 64], [45, 52, 57, 60]], scale: [62, 65, 67, 69, 72], pace: 9, busy: 0.2, bright: 520 },
  1900: { chords: [[45, 52, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]], scale: [60, 62, 64, 67, 69, 72], pace: 8, busy: 0.3, bright: 700 },
  1970: { chords: [[48, 55, 59, 64], [45, 52, 60, 67], [41, 53, 57, 64], [43, 55, 60, 62]], scale: [64, 67, 69, 72, 74, 76], pace: 7, busy: 0.42, bright: 950 },
  today: { chords: [[41, 53, 57, 64], [48, 55, 59, 64], [50, 57, 60, 65], [43, 55, 59, 62]], scale: [65, 67, 69, 72, 74, 76], pace: 7.5, busy: 0.42, bright: 950 },
  'good-news': { chords: [[43, 55, 59, 66], [48, 55, 60, 64], [52, 55, 59, 62], [50, 57, 62, 66]], scale: [67, 69, 71, 74, 76, 79], pace: 6.5, busy: 0.52, bright: 1100 },
  'made-of': { chords: [[48, 55, 60, 64], [41, 53, 60, 65], [45, 52, 60, 64], [43, 55, 59, 62]], scale: [64, 67, 69, 72, 74], pace: 7.5, busy: 0.38, bright: 850 },
  'your-town': { chords: [[50, 57, 61, 66], [47, 54, 62, 66], [43, 55, 59, 62], [45, 57, 61, 64]], scale: [66, 69, 71, 74, 76, 78], pace: 7.5, busy: 0.4, bright: 900 },
};
/** Chapter 4's music starts sparse and fills out as the town gets richer. */
export function moodFor(id, town) {
  const mood = MOODS[id] ?? MOODS.today; if (id !== 'your-town' || !town) return mood; const k = clamp01((town.income - 2800) / 13000);
  return { ...mood, busy: 0.22 + 0.32 * k, bright: 620 + 480 * k };
}
