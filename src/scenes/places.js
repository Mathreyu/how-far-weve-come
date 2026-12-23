import { ERAS } from './eras.js';
import { createGoodNews } from './goodNews.js';
import { createMadeOf } from './madeOf.js';
import { createTown } from './town.js';
import { REMOVALS } from '../data/removals.js';
import { GUESSES } from '../data/guesses.js';

export const FAIR = { id: 'good-news', chapter: 2, title: 'Good news', create: createGoodNews, factIds: ['warming-now', ...GUESSES.map((g) => g.factId)],
  hint: 'Welcome to the fair. At each exhibit, guess first, then see the data. Most of it is good news. The last exhibit is not.',
  alt: 'Pixel art of a fair on a sunny green: striped stalls, bunting, a slowly turning big wheel, a lighthouse, and visitors looking at exhibits.' };
export const MADE = { id: 'made-of', chapter: 3, title: 'What it’s made of', create: createMadeOf, factIds: ['fossil-share', 'fossil-trend', ...REMOVALS.map((r) => r.factId)],
  hint: 'Look inside everyday places. Take fossil fuels away, then try the replacements.',
  alt: 'Pixel art of a sunny lane past a farm, with haystacks, bags of fertilizer, a red tractor and a barn, and a steelworks beyond.' };
export const TOWN = { id: 'your-town', chapter: 4, title: 'Your town', create: createTown, factIds: ['energy-access', 'cool-homes', 'air-pollution', 'heat-deaths', 'lockdown-emissions', 'eu-cut-cost', 'best-investments'],
  hint: 'Choose what a village builds, and watch it grow into a town over 50 years.',
  alt: 'Pixel art of a small town seen from above in evening light: a power station, a water tower, a clinic, a factory, a school, homes with lit windows, a busy road and a wheat field.' };
/** Everywhere the walk goes, in order. */
export const PLACES = [...ERAS.map((e) => ({ ...e, chapter: 1 })), FAIR, MADE, TOWN];
export const CHAPTERS = [{ n: 1, title: 'How we got here', at: 0 }, { n: 2, title: 'The good news', at: ERAS.length }, { n: 3, title: 'What it’s made of', at: ERAS.length + 1 }, { n: 4, title: 'Your town', at: ERAS.length + 2 }];
