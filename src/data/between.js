/**
 * What happened between one era of chapter 1 and the next. Shown on the way from era i to era i + 1, and in the text version.
 * The figures come from the same series as the timeline, plus income per person (Maddison Project Database 2023, 2011 dollars),
 * child mortality, the number of people in extreme poverty and carbon dioxide from fossil fuels and cement.
 * A third entry in a cell is its year, when that is not the year of the column.
 */
const row = (label, from, to) => ({ label, from, to });
const OWID = 'https://ourworldindata.org/grapher/';
export const INCOME = [[1820, 1128], [1850, 1301], [1870, 1543], [1900, 2265], [1920, 2493], [1940, 3413], [1950, 3360], [1960, 4404], [1970, 5971], [1980, 7239], [1990, 8211], [2000, 9904], [2010, 13122], [2022, 16677]];
export const BETWEEN = [
  { title: '1800 to 1900', columns: ['1800', '1900'], span: [1820, 1900], factIds: ['growth-1800s', 'india-industry', 'slave-trade-1800s', 'famines-1800s'], rows: [
    row('Income per person', ['$1,130', 1820], ['$2,270']),
    row('Life expectancy', ['28.5 years'], ['32 years']),
    row('Children who died before age five', ['43%'], ['41%']),
    row('Share in extreme poverty', ['76%', 1820], ['60%']),
    row('Number in extreme poverty', ['757 million', 1820], ['916 million']),
    row('Carbon dioxide, billion tonnes a year', ['0.03'], ['2']),
  ] },
  { title: '1900 to 1970', columns: ['1900', '1970'], span: [1900, 1970], factIds: ['wars-and-depression', 'health-before-income', 'postwar-growth', 'china-famine'], rows: [
    row('Income per person', ['$2,270'], ['$5,970']),
    row('Life expectancy', ['32 years'], ['56.3 years']),
    row('Children who died before age five', ['41%'], ['14%']),
    row('Share in extreme poverty', ['60%'], ['45%']),
    row('Number in extreme poverty', ['916 million'], ['1.64 billion']),
    row('Carbon dioxide, billion tonnes a year', ['2'], ['14.7']),
  ] },
  { title: '1970 to today', columns: ['1970', 'Latest'], span: [1970, 2022], factIds: ['asia-growth', 'africa-stall', 'global-inequality', 'co2-since-1970'], rows: [
    row('Income per person', ['$5,970'], ['$16,680', 2022]),
    row('Life expectancy', ['56.3 years'], ['73.2 years', 2023]),
    row('Children who died before age five', ['14%'], ['3.7%', 2024]),
    row('Share in extreme poverty', ['45%'], ['10%', 2018]),
    row('Number in extreme poverty', ['1.64 billion'], ['784 million', 2018]),
    row('Carbon dioxide, billion tonnes a year', ['14.7'], ['39', 2025]),
  ] },
];
export const FIGURE_SOURCES = [
  ['income', `${OWID}gdp-per-capita-maddison-project-database`], ['life expectancy', `${OWID}life-expectancy`], ['child deaths', `${OWID}global-child-mortality-timeseries`],
  ['poverty', `${OWID}share-of-population-living-in-extreme-poverty-cost-of-basic-needs`], ['carbon dioxide', `${OWID}annual-co2-emissions-per-country`],
];
/** The page between two places, or undefined. Only a single step forward has one. */
export const betweenFor = (from, to) => (to === from + 1 ? BETWEEN[from] : undefined);
