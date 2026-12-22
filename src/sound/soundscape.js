/**
 * What can be heard in each place. Everything here is on the screen: the sound of a thing grows as you walk up to it.
 * hear(id, view) returns { levels, chops, kids }: levels from 0 to 1 for each sound in synth.js.
 * view: { x, along, rain, movers, part, town }. x: the walker. along: 0 to 1 through the place, which is also its time of day.
 * movers: things that move, { train, tractor, cars: [], chops }. people: [{ x, child }]. part(key): how much of a chapter 3 object is running. town: the moment shown in chapter 4.
 */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
/** 1 beside something, fading to 0 at `reach` metres away. */
export const near = (x, at, reach) => clamp01(1 - Math.abs(x - at) / reach) ** 1.5;
const cars = (x, list = [], reach = 15) => clamp01(list.reduce((sum, at) => sum + near(x, at, reach), 0));
const evening = (along, from = 0.7) => clamp01((along - from) / (1 - from));
/** People talk when at least two of them are near: the second closest decides, and more company makes it livelier. */
export function chatter(x, people = []) {
  const close = people.map((p) => near(x, p.x, 7)).sort((a, b) => b - a); return close.length < 2 ? 0 : clamp01(close[1] + 0.12 * close.slice(2).reduce((sum, v) => sum + v, 0));
}
/** The share of children among those who can be heard, so the voices match. */
const kidsNear = (x, people = [], reach = 7) => { const close = people.filter((p) => Math.abs(p.x - x) < reach); return close.length ? close.filter((p) => p.child).length / close.length : 0; };
const PLACE = (i) => 17 + i * 10.7 + 3.1; // where chapter 3's places stand, as in madeOf.js

const HEAR = {
  1800: ({ x, rain, movers }) => ({ wind: 0.8, rain, stream: near(x, 19.7, 11), fire: near(x, 42.6, 11), crows: 0.6, sheep: Math.max(near(x, 1.3, 9), near(x, 21.5, 9), near(x, 44.4, 9)), axe: near(x, 36.9, 10), bell: near(x, 13.4, 12), chops: movers.chops }),
  1900: ({ x, movers }) => ({ wind: 0.3, birds: 0.12, works: near(x, 21.4, 16), train: near(x, movers.train ?? 999, 26) }),
  1970: ({ x, along, movers }) => ({ wind: 0.25, leaves: near(x, 25, 14), birds: 0.8 * (1 - evening(along) * 0.6), tractor: near(x, movers.tractor ?? 999, 15), cars: cars(x, movers.cars) }),
  today: ({ x, along, movers }) => ({ wind: 0.2, leaves: 0.3, birds: 0.8 * (1 - evening(along)), crickets: evening(along) * 0.7, hum: 0.25 + 0.4 * near(x, 37.6, 8), cars: cars(x, movers.cars) }),
  'good-news': ({ x, along }) => ({ wind: 0.2, leaves: 0.35, birds: 0.8 * (1 - evening(along)), crickets: evening(along) * 0.6, crowd: 0.35 }),
  'made-of': ({ x, along, part }) => ({
    wind: 0.2, leaves: 0.25, birds: 0.6 * (1 - evening(along)), crickets: evening(along) * 0.6,
    tractor: 0.8 * near(x, PLACE(0), 8) * part('ammonia-gas/tractor'), furnace: Math.max(near(x, PLACE(1), 8) * part('steel-coal/furnace'), 0.8 * near(x, PLACE(2), 8) * part('cement/kiln')),
    gas: near(x, PLACE(3), 7) * part('clean-cooking/stove'), hum: Math.max(near(x, PLACE(4), 7) * part('plastics-oil/fridge'), 0.8 * near(x, PLACE(5), 8) * part('hospital/power')), cars: 0.6 * near(x, PLACE(5), 8) * part('hospital/ambulance'),
  }),
  'your-town': ({ town, people = [] }) => {
    if (!town) return { wind: 0.4, birds: 0.4 };
    const runs = (id) => (town.grown[id] ?? 0) * (town.runs?.[id] ?? 1); const wealth = clamp01(((town.off ? town.wealth : town.income) - 3500) / 12000); const by = (id) => (town.source === id ? town.light : 0);
    return {
      wind: 0.35, leaves: 0.25, birds: 0.65, crickets: 0.25, fire: 0.45 * (1 - runs('stoves')), chatter: people.length < 2 ? 0 : Math.min(0.5, 0.15 + 0.03 * people.length),
      cars: town.grown.road > 0.98 ? runs('road') * (0.25 + 0.5 * wealth) : 0, tractor: town.grown.farm > 0.9 ? 0.4 * runs('farm') * ((town.runs?.farm ?? 1) > 0.7 ? 1 : 0) : 0, works: 0.55 * runs('factory'),
      hum: 0.45 * town.light, furnace: 0.45 * by('coal') + 0.25 * by('gas'), gush: 0.6 * by('hydro'), blades: 0.6 * by('wind'),
    };
  },
};
export function hear(id, view) { const v = { movers: {}, part: () => 1, rain: 0, along: 0, x: 0, ...view }; const { chops, ...levels } = { chatter: chatter(v.x, v.people), ...HEAR[id]?.(v) }; return { levels, chops, kids: kidsNear(v.x, v.people, id === 'your-town' ? 99 : 7) }; }

/**
 * Slow, dreamy music in the style of vaporwave, made as it plays: warm synths with a tape wobble, electric piano, bass, echoing bells and a soft beat.
 * chords: one a bar as MIDI numbers, the bass note first. scale: notes for the bells.
 * pace: seconds in a bar. busy: how often a bell plays, 0 to 1. beat: how loud the drums are, 0 to 1. bright: tone of the synths, in hertz.
 */
export const MOODS = {
  // no beat yet, and the darkest tone: life is hard here
  1800: { chords: [[38, 57, 60, 64, 65], [46, 57, 62, 65], [41, 57, 60, 64], [48, 55, 62, 64, 69]], scale: [65, 67, 69, 72, 74], pace: 4.4, busy: 0.22, beat: 0, bright: 750 },
  1900: { chords: [[45, 55, 60, 64, 71], [41, 57, 60, 64], [48, 55, 59, 64], [43, 59, 62, 64, 67]], scale: [64, 67, 69, 72, 74, 76], pace: 3.7, busy: 0.3, beat: 0.45, bright: 1000 },
  1970: { chords: [[43, 54, 59, 62, 66], [42, 52, 57, 61, 64], [47, 57, 62, 66], [38, 57, 61, 64, 66]], scale: [66, 69, 71, 74, 76, 78], pace: 3.3, busy: 0.4, beat: 0.9, bright: 1400 },
  today: { chords: [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 53, 57, 60, 64], [48, 55, 59, 62, 64]], scale: [67, 69, 72, 74, 76, 79], pace: 3.4, busy: 0.42, beat: 0.9, bright: 1400 },
  'good-news': { chords: [[46, 57, 62, 65, 69], [45, 55, 60, 64, 67], [38, 57, 60, 64, 65], [48, 58, 62, 65, 67]], scale: [69, 72, 74, 77, 79, 81], pace: 3.2, busy: 0.5, beat: 1, bright: 1600 },
  'made-of': { chords: [[39, 55, 58, 62, 65], [38, 53, 57, 60, 65], [43, 53, 58, 62, 69], [41, 55, 58, 63, 67]], scale: [67, 70, 72, 74, 77, 79], pace: 3.5, busy: 0.36, beat: 0.8, bright: 1250 },
  'your-town': { chords: [[43, 59, 62, 66, 69], [42, 57, 61, 64, 69], [40, 55, 59, 62, 66], [45, 55, 59, 62, 66]], scale: [66, 69, 71, 74, 76, 78], pace: 3.5, busy: 0.4, beat: 0.8, bright: 1300 },
};
/** Chapter 4's music starts without a beat and fills out as the town gets richer. */
export function moodFor(id, town) {
  const mood = MOODS[id] ?? MOODS.today; if (id !== 'your-town' || !town) return mood; const k = clamp01((town.income - 2800) / 13000);
  return { ...mood, busy: 0.26 + 0.24 * k, beat: clamp01(k * 1.6), bright: 900 + 600 * k };
}
