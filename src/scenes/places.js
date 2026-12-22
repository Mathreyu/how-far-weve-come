import { ERAS } from './eras.js';
import { createGoodNews } from './goodNews.js';
import { GUESSES } from '../data/guesses.js';

export const FAIR = { id: 'good-news', chapter: 2, title: 'Good news', create: createGoodNews, factIds: ['warming-now', ...GUESSES.map((g) => g.factId)],
  hint: 'Welcome to the fair. At each exhibit, guess first, then see the data.',
  alt: 'Pixel art of a fair on a sunny green: striped stalls, bunting, a slowly turning big wheel, a lighthouse, and visitors looking at exhibits.' };
/** Everywhere the walk goes, in order. */
export const PLACES = [...ERAS.map((e) => ({ ...e, chapter: 1 })), FAIR];
export const CHAPTERS = [{ n: 1, title: 'How we got here', at: 0 }, { n: 2, title: 'The good news', at: ERAS.length }];
