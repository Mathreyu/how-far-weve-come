/** Every number behind "Your town". A village of 1,000 people gets 50 years and a few coins each decade. */
export const SETTINGS = {
  decades: 5, people: 1000, birthsPerYear: 30,
  // the typical country using under 2 MWh of energy per person
  start: { energy: 1, income: 2800, child: 6, school: 5.6 },
  coins: [[6000, 2], [11000, 3], [Infinity, 4]], // coins a decade while income is below each level
  growth: { base: 0.07, link: 0.51 }, // log income per decade; log income per log energy
  // children who die before age 5 (%) and how long people live there: medians of about 200 countries in 2022
  lifeByChild: [[0.4, 81.3], [0.75, 77.4], [1.25, 74.8], [2, 72.3], [3.25, 68.7], [4.75, 65.5], [6.25, 63], [9.5, 60.5]],
  child: { water: 0.75, farm: 0.69, clinic: 0.75, clinicWithPower: 0.6, stoves: 0.94, seedsOnly: 0.845 },
  electricShare: 0.4, // electricity delivered for each unit of energy put in
  co2Fuel: 0.25, // tonnes per MWh of oil and gas burned outside power stations
  smokePerDecade: 13.8, // deaths a decade per 1,000 people cooking over smoky fires
  warmingPer1000Gt: 0.45,
  newMaterialsWithoutFossil: 20,
};
/** energy: MWh per person. fuel: how much of that is oil or gas burned directly. electric: how much comes from the power station. */
export const BUILDS = [
  { id: 'water', name: 'Clean water', cost: 1, energy: 0.2, fuel: 0, electric: 0.2, gives: 'A quarter fewer child deaths', done: 'Clean water reaches every street, so fewer children fall ill.' },
  { id: 'clinic', name: 'Clinic with vaccines', cost: 2, energy: 0.2, fuel: 0, electric: 0.2, gives: 'A quarter fewer child deaths, more once it has power', done: 'The clinic opens. Children are vaccinated and births are safer.' },
  { id: 'farm', name: 'Fertilizer and seeds', cost: 1, energy: 1.5, fuel: 1.5, electric: 0, gives: 'Bigger harvests, 31% fewer child deaths', done: 'Harvests grow, and children eat better.' },
  { id: 'stoves', name: 'Clean stoves', cost: 1, energy: 0.6, fuel: 0.6, electric: 0, gives: 'No more smoky kitchens', done: 'Bottled gas replaces wood fires, and the smoke leaves the kitchens.' },
  { id: 'school', name: 'School', cost: 1, energy: 0.1, fuel: 0, electric: 0.1, gives: 'One more year of schooling each decade', done: 'The school opens its doors.' },
  { id: 'road', name: 'Paved road', cost: 2, energy: 3, fuel: 3, electric: 0, gives: 'Higher income, and a way in for a factory', done: 'Lorries and buses arrive on the new road. Farmers can sell further away.' },
  { id: 'power', name: 'Power station', cost: 3, energy: 5, fuel: 0, electric: 5, gives: 'Higher income, light at night, a better clinic', done: 'The lights come on.' },
  { id: 'homes', name: 'Fridges and fans', cost: 2, energy: 3, fuel: 0, electric: 3, needs: ['power'], gives: 'Higher income, easier days', done: 'Fridges, fans and washing machines save hours of work.' },
  { id: 'factory', name: 'Factory', cost: 3, energy: 7, fuel: 4.2, electric: 2.8, needs: ['power', 'road'], gives: 'The biggest rise in income', done: 'The factory opens, and brings jobs to the town.' },
];
/** deaths: per TWh of electricity. co2: tonnes per MWh of electricity. */
export const SOURCES = [
  { id: 'coal', name: 'Coal', extra: 0, deaths: 24.6, co2: 0.97, fossil: true, note: 'Ready at once, always on. The most pollution.' },
  { id: 'gas', name: 'Gas', extra: 0, deaths: 2.8, co2: 0.44, fossil: true, note: 'Ready at once, always on. Less pollution than coal.' },
  { id: 'hydro', name: 'Hydro', extra: 0, deaths: 1.3, co2: 0.024, note: 'Clean and always on, but the river is small: a factory would cost 1 more coin.' },
  { id: 'nuclear', name: 'Nuclear', extra: 1, deaths: 0.03, co2: 0.006, note: 'Clean and always on. Costs 1 more coin, and is ready 10 years later.' },
  { id: 'wind', name: 'Wind and solar', extra: 1, deaths: 0.04, co2: 0.03, note: 'Clean. Costs 1 more coin, for batteries or backup.' },
];
/** Sample games for the text version and the rules page. */
export const PLANS = [
  { id: 'growth', name: 'Growth first', turns: [['road'], ['power'], ['factory'], ['school', 'stoves', 'homes'], ['water', 'clinic', 'farm']], source: 'gas' },
  { id: 'health', name: 'Health first, then growth', turns: [['water', 'farm'], ['clinic'], ['school', 'stoves'], ['power'], ['homes', 'road']], source: 'gas' },
  { id: 'only', name: 'Health and nothing more', turns: [['water', 'farm'], ['clinic'], ['school', 'stoves'], [], []], source: 'gas' },
];

const owid = (name, slug) => ({ name: `Our World in Data: ${name}`, url: `https://ourworldindata.org/grapher/${slug}` });
const ENERGY = owid('energy use per person', 'per-capita-energy-use'); const INCOME = owid('income per person', 'gdp-per-capita-worldbank'); const CHILD = owid('child mortality', 'child-mortality'); const LIFE = owid('life expectancy', 'life-expectancy'); const SCHOOL = owid('years of schooling', 'mean-years-of-schooling-long-run');
const SAFE = { name: 'Our World in Data: safest sources of energy', url: 'https://ourworldindata.org/safest-sources-of-energy' };
const SMOKE = { name: 'WHO: household air pollution', url: 'https://www.who.int/news-room/fact-sheets/detail/household-air-pollution-and-health' };
const measured = (topic, text, ...sources) => ({ kind: 'measured', topic, text, sources });
const judgement = (topic, text, ...sources) => ({ kind: 'judgement', topic, text, sources });

export const RULES = [
  measured('The village at the start', 'It is like the typical country among about 40 that used under 2 MWh of energy per person in 2022: 6% of children die before age 5, schooling lasts 5.6 years and income is about $2,800 a person. The schooling figures are a few years older.', ENERGY, CHILD, SCHOOL, INCOME),
  measured('Energy and income', 'In 84 countries that used under about 7 MWh of energy per person in 1990, faster growth in energy use up to 2019 went with faster growth in income (correlation about 0.7). The fastest third grew their energy use about 4 times and their income about 2.5 times; the slowest third grew income about 1.2 times. The town follows that pattern. This is a correlation: growth in income also raises energy use.', ENERGY, INCOME),
  measured('Energy and longer lives', 'Over the same years, once income growth is taken into account, growth in energy use had almost no link with longer lives or more schooling (correlations below 0.1). So in the town, energy alone does not improve them. The things you build do.', ENERGY, LIFE, SCHOOL),
  measured('How long people live', 'It follows from how many children survive, as in about 200 countries in 2022.', CHILD, LIFE),
  measured('Clean water', 'Across 18 trials, treating drinking water cut the odds of a child dying before age 5 by 25 to 28%. We read the summary, not the full paper.', { name: 'Kremer et al.: water treatment and child mortality', url: 'https://bfi.uchicago.edu/working-paper/2022-26/' }),
  measured('Fertilizer and better seeds', 'A study of 600,000 children estimates that infant deaths in sub-Saharan Africa would fall by 31% if modern crops spread there as they did in South Asia. We read the university’s summary.', { name: 'UC San Diego: the Green Revolution', url: 'https://today.ucsd.edu/story/green-revolution-saved-over-100-million-infant-lives-in-developing-world-yet-could-go-further' }),
  measured('Vaccines', 'The WHO says vaccines against 14 diseases have directly contributed to cutting infant deaths by 40% worldwide over 50 years.', { name: 'WHO: 154 million lives saved', url: 'https://www.who.int/news/item/24-04-2024-global-immunization-efforts-have-saved-at-least-154-million-lives-over-the-past-50-years' }),
  judgement('The clinic and electricity', 'We give the clinic the full 40% once it has power and 25% before that. Close to 1 billion people rely on clinics with unreliable electricity or none, but we found no measured split.', { name: 'WHO: electricity in health-care facilities', url: 'https://www.who.int/news-room/fact-sheets/detail/electricity-in-health-care-facilities' }),
  measured('Kitchen smoke', 'Smoke from cooking fires is linked to 2.9 million deaths a year (2021) among 2.1 billion people: about 14 a decade for every 1,000. About 309,000 are children under 5, roughly 6% of all deaths at that age. These figures are modelled, not counted.', SMOKE),
  measured('School', 'Schooling grew by about 2.7 years from 1990 to 2020 in about 50 of those low-energy countries. With a school, the town gains 1 year a decade.', SCHOOL),
  measured('Roads', 'In a study of 15 villages in Ethiopia, all-weather roads cut the share of people in poverty by 6.9 percentage points. We read the summary.', { name: 'Dercon et al. 2009', url: 'https://econpapers.repec.org/RePEc:oup:ajagec:v:91:y:2009:i:4:p:1007-1021' }),
  measured('Power lines alone', 'Two of three trials that connected single homes to the grid found no effect on household welfare within one to four years. Studies of whole regions are mixed: some found gains in work, income or spending, and others found none. In the town, power pays off through what you build with it.', { name: 'J-PAL: evidence on electricity access', url: 'https://www.povertyactionlab.org/policy-insight/expanding-household-electricity-access' }),
  measured('Making electricity', 'Deaths from accidents and air pollution per terawatt-hour: coal 24.6, gas 2.8, hydro 1.3, wind 0.04, nuclear 0.03 and solar 0.02. The coal and gas figures come from European plants with pollution controls.', SAFE),
  judgement('Choosing a power source', 'The extra coins for nuclear, wind and solar, the 10-year wait for nuclear and the small river are our own choices. Vehicles run on oil, stoves on bottled gas and fertilizer on natural gas, whatever you choose.'),
  judgement('Coins', 'You get 2 coins a decade, 3 once income passes $6,000 and 4 once it passes $11,000. Unspent coins carry over. The prices, and how much energy each thing uses, are our own choices.'),
  judgement('Children saved', 'We assume 30 births a year for 1,000 people, and count every child who would have died in the village as it was.'),
  judgement('If everyone lived like this', 'We multiply the town’s emissions by a billion people for 50 years. Each 1,000 billion tonnes of CO2 adds about 0.45°C (likely range 0.27 to 0.63).', { name: 'IPCC AR6: Summary for Policymakers', url: 'https://www.ipcc.ch/report/ar6/wg1/chapter/summary-for-policymakers/' }),
  judgement('Switching it all off', 'Everything that runs on coal, oil or gas stops, and nothing replaces it. Income and health then settle where the rest of the rules put them. Better seeds keep half of the harvest’s benefit.'),
  measured('Materials', 'About 90% of new plastic starts as oil or gas, and about 70% of steel comes from furnaces that run mostly on coal (both 2024). The rest needs electricity.', { name: 'Plastics Europe: the Fast Facts 2025', url: 'https://plasticseurope.org/de/wp-content/uploads/sites/3/2025/10/PE_TheFacts_25_digital-A4.pdf' }, { name: 'World Steel in Figures 2025', url: 'https://worldsteel.org/wp-content/uploads/World-Steel-in-Figures-2025.pdf' }),
  judgement('A very good run', 'A full town uses about 20 times as much energy after 50 years. From 1972 to 2022, the fastest low-energy country in the data, Bangladesh, managed about 15 times, and the typical one about 4. The town also has no wars, epidemics, debt or bad government, and its improvements add up without overlapping.'),
];
