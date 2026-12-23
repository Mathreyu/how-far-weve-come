const OWID_POWER = { name: 'Our World in Data: low-carbon electricity', url: 'https://ourworldindata.org/grapher/share-electricity-low-carbon' };
/** How ready a replacement is. level: how much of the object comes back in the scene. */
export const READY = {
  available: { label: 'Available now', level: 1, means: 'works today and is on sale' },
  scaling: { label: 'Scaling up', level: 0.55, means: 'works, but is still small or costly' },
  hard: { label: 'Still hard', level: 0, means: 'no good replacement at scale yet' },
};
export const MODES = [['today', 'Today'], ['without', 'Without fossil fuels'], ['swap', 'With replacements']];
/**
 * One place per fact, in walking order. use: what fossil fuels do here. without: how much still works with none (default 0).
 * Every replacement carries its own source.
 */
export const REMOVALS = [
  { factId: 'ammonia-gas', name: 'Farm',
    today: 'Natural gas becomes fertilizer, and diesel pulls the plough.',
    without: 'Harvests shrink and the tractor stops. Fertilizer helps feed about half the world.',
    swap: 'Both jobs can be done with electricity. Both are just getting started.',
    parts: [
      { id: 'fertilizer', name: 'Fertilizer', use: 'Raw material: natural gas', ready: 'scaling', swap: 'It can be made with clean electricity instead, at a higher cost today.', source: { name: 'IEA', url: 'https://www.iea.org/reports/ammonia-technology-roadmap/executive-summary' } },
      { id: 'tractor', name: 'Tractor', use: 'Fuel: diesel', ready: 'scaling', swap: 'Small electric tractors are on sale. Big field machines still run on diesel.', source: { name: 'Fendt', url: 'https://www.fendt.com/int/fendt-e100-vario' } },
    ] },
  { factId: 'steel-coal', name: 'Steelworks',
    today: 'Coal melts iron ore and turns it into iron. Electric furnaces melt scrap.',
    without: 'The coal furnace stops. The electric one runs only on low-carbon power.',
    swap: 'Recycled steel is ready. New steel from ore is taking its first steps.',
    parts: [
      { id: 'furnace', name: 'New steel from ore', use: 'Heat and raw material: coal', ready: 'hard', swap: 'Hydrogen can do coal’s job, but no full-scale plant is running yet. The first, in Sweden, is still being built and has needed more money than planned.', source: { name: 'Stockholm Environment Institute', url: 'https://www.sei.org/wp-content/uploads/2026/02/2025-year-in-review-green-steel.pdf' } },
      { id: 'recycled', name: 'Recycled steel', use: 'Electricity, partly from coal and gas', without: 0.43, ready: 'available', swap: 'Electric furnaces already make about 29% of the world’s steel, mostly from scrap. The limit is how much scrap there is.', source: { name: 'World Steel in Figures 2025', url: 'https://worldsteel.org/wp-content/uploads/World-Steel-in-Figures-2025.pdf' } },
    ] },
  { factId: 'cement', name: 'Building site',
    today: 'A very hot kiln turns limestone into cement, and cement into homes.',
    without: 'The kiln cools, so there is no new concrete.',
    swap: 'The kiln can burn other fuels. The limestone is the harder part.',
    parts: [
      { id: 'kiln', name: 'Kiln heat', use: 'Fuel: coal and others', ready: 'scaling', swap: 'Waste and plant material already supply about 56% of the fuel for the European Union’s kilns.', source: { name: 'Cement Europe', url: 'https://cembureau.eu/policy-focus/access-to-infrastructure-energy-and-raw-materials/electricity-energy/' } },
      { id: 'concrete', name: 'Concrete without CO2', use: 'Heated limestone gives off CO2', ready: 'hard', swap: 'A clean kiln does not change what limestone gives off. New recipes are being tried, and the first full-scale carbon capture plant at a cement works opened in Norway in 2025.', source: { name: 'Heidelberg Materials', url: 'https://www.heidelbergmaterials.com/en/pr-2025-06-18' } },
    ] },
  { factId: 'clean-cooking', name: 'Kitchen',
    today: 'Gas cooks dinner without filling the room with smoke.',
    without: 'The gas stoves go out. Some families might go back to wood.',
    swap: 'Electric stoves are ready wherever the power is reliable.',
    parts: [
      { id: 'stove', name: 'Gas stove', use: 'Fuel: natural gas', ready: 'available', swap: 'Electric stoves cook just as cleanly at home.', source: { name: 'WHO', url: 'https://www.who.int/en/news-room/fact-sheets/detail/household-air-pollution-and-health' } },
      { id: 'bottle', name: 'Cooking off the grid', use: 'Fuel: bottled gas', ready: 'scaling', swap: 'About 655 million people have no electricity at home, so an electric stove is no use to them yet. Until power arrives, bottled gas is a clean step up from wood smoke.', source: { name: 'Tracking SDG7 2026', url: 'https://www.iea.org/reports/tracking-sdg7-the-energy-progress-report-2026' } },
    ] },
  { factId: 'plastics-oil', name: 'Pantry',
    today: 'Oil becomes tubs, bottles and wrap. The fridge keeps food fresh.',
    without: 'New plastic runs out, and the fridge has less power to draw on.',
    swap: 'The fridge works with any electricity. Plastic is harder to replace.',
    parts: [
      { id: 'fridge', name: 'Fridge', use: 'Electricity, partly from coal and gas', without: 0.43, ready: 'scaling', swap: 'The fridge itself needs no change. About 43% of the world’s electricity is already low-carbon: water, nuclear, wind, solar and others.', source: OWID_POWER },
      { id: 'plastic', name: 'Plastic containers', use: 'Raw material: oil and gas', ready: 'hard', swap: 'Glass, metal and paper can replace some of it. Recycling is small so far: about 9% of plastic waste in 2019.', source: { name: 'Our World in Data', url: 'https://ourworldindata.org/grapher/share-plastic-fate' } },
    ] },
  { factId: 'hospital', name: 'Hospital',
    today: 'Oil brings patients in and becomes syringes, gloves and medicines.',
    without: 'Ambulances stop, lights dim and clean supplies run short.',
    swap: 'Transport and power are on their way. Medical supplies will need oil for longer.',
    parts: [
      { id: 'ambulance', name: 'Ambulance', use: 'Fuel: diesel', ready: 'scaling', swap: 'London already has 41 fully electric ambulances on the road.', source: { name: 'London Ambulance Service', url: 'https://www.londonambulance.nhs.uk/2026/07/29/london-ambulance-service-supercharges-to-zero-emissions-with-nearly-80-new-electric-vehicles/' } },
      { id: 'power', name: 'Light and power', use: 'Electricity, partly from coal and gas', without: 0.43, ready: 'scaling', swap: 'About 43% of the world’s electricity is already low-carbon.', source: OWID_POWER },
      { id: 'supplies', name: 'Syringes, gloves, medicines', use: 'Raw material: oil', ready: 'hard', swap: 'A 2011 study found few substitutes. Here oil is a material, not something to burn.', source: { name: 'Hess et al. 2011', url: 'https://ideas.repec.org/a/aph/ajpbhl/10.2105-ajph.2011.300233_6.html' } },
    ] },
];
export const removalFor = (factId) => REMOVALS.find((r) => r.factId === factId);
/** How much of a part is standing: 1 all of it, 0 only its outline. */
export const levelOf = (part, mode) => (mode === 'today' ? 1 : mode === 'without' ? part.without ?? 0 : Math.max(part.without ?? 0, READY[part.ready].level));
