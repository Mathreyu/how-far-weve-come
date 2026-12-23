import { createVillage } from './village1800.js';
import { createEra1900 } from './era1900.js';
import { createEra1970 } from './era1970.js';
import { createEraToday } from './eraToday.js';

/**
 * figures: world averages from the same Our World in Data series as the facts.
 * energy = total use compared with 1800, traditional fuels included. life = years. poverty = % of people.
 * mix = share of world energy by source, in %, from OWID global-energy-substitution (primary energy, before conversion losses; last row 2025).
 * `at` gives the year of a figure when it is not the era's own.
 */
export const ERAS = [
  { id: '1800', title: '1800', create: createVillage, factIds: ['child-mortality', 'extreme-poverty', 'energy-growth'],
    hint: 'Life is hard here. Most energy comes from wood, wind and muscle.',
    alt: 'Pixel art of a village in 1800 on a wet, grey day. A family in ragged clothes mourns beside small graves at a stone church, and a woman carries water past a cottage with a rotting roof.',
    figures: { energy: { value: 1 }, life: { value: 28.5 }, poverty: { value: 76, at: 1820 } }, mix: { fossil: 1.7, wood: 98.3 } },
  { id: '1900', title: '1900', create: createEra1900, factIds: ['coal-1900'],
    hint: 'Coal has arrived. It brings warmth, lamplight and machines that spare people’s backs, along with thick smoke.',
    alt: 'Pixel art of a town in 1900: brick terraced houses with lit windows, a factory with tall smoking chimneys, and heaps of coal.',
    figures: { energy: { value: 2.1 }, life: { value: 32 }, poverty: { value: 60 } }, mix: { fossil: 49.4, wood: 50.5, steady: 0.1 } },
  { id: '1970', title: '1970', create: createEra1970, factIds: ['price-of-light', 'famine-forecast', 'fertilizer'],
    hint: 'Light comes at the flick of a switch, and machines do the heavy work.',
    alt: 'Pixel art of 1970: a painted house beside a road with cars, a wheat field with a red tractor, and cooling towers on the horizon.',
    figures: { energy: { value: 11.4 }, life: { value: 56.3 }, poverty: { value: 45 } }, mix: { fossil: 82.9, wood: 14.7, steady: 2.2, other: 0.2 } },
  { id: 'today', title: 'Today', create: createEraToday, factIds: ['warm-homes', 'life-expectancy', 'energy-and-wealth', 'air-pollution'],
    hint: 'Plentiful energy lights, warms and feeds this town, and about four-fifths of the world’s supply is coal, oil and gas. Worldwide, about one person in ten lived in extreme poverty in 2018.',
    alt: 'Pixel art of a town today: a modern hospital, three generations of a family, cars, and the smoking chimneys of a power station behind. One wind turbine stands on a hill.',
    figures: { energy: { value: 31, at: 2025 }, life: { value: 73.2, at: 2023 }, poverty: { value: 10, at: 2018 } }, mix: { fossil: 80.9, wood: 6.2, steady: 7.4, windsun: 3.1, other: 2.4 }, mixAt: 2025 },
];
