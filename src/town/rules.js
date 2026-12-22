/** Every number the town uses. The town is the world in miniature: it starts with the world's own energy mix. */
export const SETTINGS = {
  length: 60, // years played, whatever is chosen, so runs can be compared
  // percent of each need met by each source today
  mix: {
    power: { coal: 33, oil: 2.6, gas: 21.8, other: 42.6 },
    heat: { coal: 28, oil: 12, gas: 35, other: 25 },
    move: { coal: 0, oil: 90, gas: 5, other: 5 },
    // things made from fossil fuels; the town's materials are half of each
    plastics: { coal: 0, oil: 90, gas: 0, other: 10 },
    steel: { coal: 70, oil: 0, gas: 0, other: 30 },
  },
  // percent of each fuel that is used today as raw material, not burned for power, heat or travel
  raw: { coal: 17, oil: 17, gas: 5 },
  // how many percentage points of each need replacements can take over each year
  pace: {
    slow: { power: 0.9, heat: 0.6, move: 0.8, plastics: 0.3, steel: 0.5 },
    steady: { power: 1.8, heat: 1.2, move: 1.6, plastics: 0.6, steel: 1 },
    fast: { power: 3.6, heat: 2.1, move: 3.3, plastics: 1.2, steel: 1.7 },
  },
  fertilizerFeeds: 48,
  foodFirst: { transport: 20 },
  pollution: { coal: 49.7, oil: 45.1, gas: 5.2 },
  cleanAirGain: 8,
  healthWeights: { food: 0.5, heat: 0.25, power: 0.25, materials: 0.1 },
  energy: { coal: 32.1, oil: 38.8, gas: 29.1 },
  fullSwitchCost: 3.7,
  hurry: { slow: 1, steady: 1, fast: 2 },
  co2: { coal: 15.72, oil: 12.84, gas: 8.09, other: 2.35 },
  warmingNow: 1.43,
  warmingPer1000Gt: 0.45,
  damage: { low: 3.6, highPerDegree: 20 },
};
const owid = (name, slug) => ({ name: `Our World in Data: ${name}`, url: `https://ourworldindata.org/grapher/${slug}` });
const UN = { name: 'UN and partners: Tracking SDG7 2025', url: 'https://unstats.un.org/unsd/energystats/pubs/documents/sdg_7_2025.pdf' };
const POCKET = { name: 'UN Energy Statistics Pocketbook 2025', url: 'https://unstats.un.org/unsd/energystats/pubs/documents/2025pb-web.pdf' };
const PLASTIC = { name: 'Plastics Europe: the Fast Facts 2025', url: 'https://plasticseurope.org/de/wp-content/uploads/sites/3/2025/10/PE_TheFacts_25_digital-A4.pdf' };
const STEEL = [{ name: 'World Steel in Figures 2025', url: 'https://worldsteel.org/wp-content/uploads/World-Steel-in-Figures-2025.pdf' }, { name: 'World Steel in Figures 2017', url: 'https://worldsteel.org/wp-content/uploads/World-Steel-in-Figures-2017.pdf' }];
const measured = (topic, text, ...sources) => ({ kind: 'measured', topic, text, sources });
const judgement = (topic, text, ...sources) => ({ kind: 'judgement', topic, text, sources });

export const RULES = [
  measured('Power today', 'Coal makes 33% of electricity, gas 22%, oil 3% and low-carbon sources 43% (2025).', owid('electricity by source', 'share-elec-by-source')),
  measured('Heat today', 'Fossil fuels supply about 75% of heat (2021, IRENA, read only in a search excerpt). A UN report we read in full says more than three-quarters.', UN, { name: 'IRENA: power to heat', url: 'https://www.irena.org/Innovation-landscape-for-smart-electrification/Power-to-heat-and-cooling/Status' }),
  judgement('Heat, fuel by fuel', 'We split that 75% into gas 35, coal 28 and oil 12. We did not find a measured split.'),
  measured('Travel today', 'Oil supplies about 90% of the energy for transport, gas about 5%, and biofuels and electricity the rest (2022).', POCKET),
  measured('Materials today', 'About 90% of new plastic is made from fossil raw materials (2024). About 70% of steel comes from furnaces that run mostly on coal, and 29% from electric ones (2024).', PLASTIC, STEEL[0]),
  judgement('What materials stand for', 'Materials is half plastics and half steel, and counts only new things: whatever already exists stays in use. Plastics stand for everything made from oil: medical supplies, many medicines, clothing fibres, paint, asphalt and lubricants. We count their raw material as oil, although some is gas or coal. Recycling and electric furnaces need power, so they slow down when power is short.'),
  measured('Fuel or raw material', 'About 17% of the world’s oil and 5% of its gas is not burned for energy but made into things (2022). Most of that gas becomes fertilizer.', POCKET),
  judgement('Coal for steel', 'We count 17% of coal as raw material for steel. That is our own sum: 780 kg of coal for each tonne of steel from coal furnaces, compared with all coal used.', { name: 'World Steel Association: Steel Facts', url: 'https://worldsteel.org/wp-content/uploads/SteelFacts_update-June-2026.pdf' }, STEEL[0], POCKET),
  measured('Food', 'Fertilizer feeds about 48% of people. It is made mostly with natural gas, and most of the rest with coal.', { name: 'Our World in Data: fertilizer', url: 'https://ourworldindata.org/how-many-people-does-synthetic-fertilizer-feed' }, { name: 'IEA: Ammonia Technology Roadmap', url: 'https://www.iea.org/reports/ammonia-technology-roadmap/executive-summary' }),
  judgement('Things that need fossil fuels most come first', 'The town shares out one supply of each fuel. Fertilizer gets gas or coal first, and plastics and steel get oil and coal first, because they are the hardest to replace. Power, heat and travel share what is left. The last 20% of transport goes to food and emergencies.'),
  measured('Replacements: slow', 'The world’s own pace. Low-carbon power gained about 0.9 points of share a year (2015 to 2025), modern renewable heat about 0.6 (2019 to 2024, search excerpt only) and electric cars about 0.8 (2024 to 2025). Recycled and plant-based plastic gained about 0.3 (2018 to 2024) and electric steel furnaces about 0.5 (2016 to 2024). For heat, sources differ: a UN report found only about 0.2 points a year from 2012 to 2022.', owid('low-carbon electricity', 'share-electricity-low-carbon'), UN, { name: 'IEA: renewable heat', url: 'https://www.iea.org/reports/renewables-2025/renewable-heat' }, owid('electric share of cars', 'share-car-stocks-electric'), PLASTIC, ...STEEL),
  measured('Replacements: fast', 'The pace of front-runners. Over ten years: 3.6 points a year for power (United Kingdom, 2010 to 2020), 2.1 for heat (Denmark, 2010 to 2020) and 3.3 for cars (Norway, 2015 to 2025). Over shorter periods: 1.2 for plastic (Europe, 2018 to 2024) and 1.7 for steel (Italy, 2016 to 2024).', owid('low-carbon electricity', 'share-electricity-low-carbon'), { name: 'Eurostat: renewable heating and cooling', url: 'https://ec.europa.eu/eurostat/databrowser/view/nrg_ind_ren/default/table' }, owid('electric share of cars', 'share-car-stocks-electric'), PLASTIC, ...STEEL),
  judgement('Replacements: steady', 'Twice the slow pace above, kept up for as long as the town needs. If clean heat really grows as slowly as the UN report found, this is about six times its recent pace.'),
  judgement('Cars stand for all transport', 'Lorries, ships and planes are harder to switch than cars, so this is generous to the replacements. Clean fertilizer is assumed to grow as fast as clean heat. Electric furnaces run mostly on scrap steel, and we ignore how much scrap there is, which is also generous.'),
  measured('Cleaner air', 'Each unit of energy from coal or oil is linked to far more air pollution deaths than gas: about 25, 18 and 3 deaths per terawatt-hour. These are rates for electricity.', { name: 'Our World in Data: safest sources of energy', url: 'https://ourworldindata.org/safest-sources-of-energy' }),
  judgement('Health', 'Full health today is 100. Ending all fossil fuel pollution adds 8, because one study links 5.1 million of about 60 million yearly deaths to it; other estimates run from 1 to 9 million. Shortages take away more: half the food shortage, a quarter each of the heat and power shortages, and a tenth of the materials shortage, because hospitals need supplies.', { name: 'Lelieveld et al. 2023, The BMJ', url: 'https://www.bmj.com/content/383/bmj-2023-077784' }, owid('deaths per year', 'number-of-deaths-per-year')),
  judgement('Cost of switching', 'A full switch costs 3.7% of income: the middle estimate of a European study, whose models ranged from about 1% to 10%. We double it for the fast pace.', { name: 'Knopf et al. 2013', url: 'https://publications.pik-potsdam.de/pubman/item/item_18943_1/component/file_18944/6092oa.pdf' }),
  measured('Warming', 'If the whole world made the town’s choice, each 1,000 billion tonnes of CO2 would add about 0.45°C (likely range 0.27 to 0.63). We start at 1.43°C and 39 billion tonnes a year.', { name: 'Carbon Brief: IPCC sixth assessment', url: 'https://www.carbonbrief.org/in-depth-qa-the-ipccs-sixth-assessment-report-on-climate-science/' }, owid('CO2 by source', 'co2-by-source')),
  measured('Cost of warming', 'Shown as a range, because experts disagree widely: from Lomborg’s 3.6% of income at 4°C to over 20% for each 1°C in Bilal and Känzig.', { name: 'Lomborg 2020', url: 'https://www.sciencedirect.com/science/article/pii/S0040162520304157' }, { name: 'Bilal and Känzig', url: 'https://www.nber.org/papers/w32450' }),
  judgement('Left out', 'The town does not grow or get richer, and it ignores new inventions, other greenhouse gases and wood smoke from people going back to wood fires. It counts oil used for plastics as if it were burned, so warming and pollution come out slightly too high. It leaves out the cost of replacing materials, and the extra cost of backup for wind and solar, which rises as a grid nears zero fossil fuels.'),
];
