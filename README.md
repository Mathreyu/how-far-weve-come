# How Far We've Come

**[Take the walk](https://mathreyu.github.io/how-far-weve-come/)**

A pixel-art walk through energy, progress and climate. Every fact comes with its sources and a catch.

- **Chapter 1, How we got here:** 1800, 1900, 1970 and today. Between them, a page shows how income, health, poverty and emissions changed in those years.
- **Chapter 2, The good news:** seven exhibits where you guess first, then see the data. Five show measured progress, one is an economist's projection, and the last shows a trend that is still getting worse.
- **Chapter 3, What it's made of:** take fossil fuels away from a farm, steelworks, building site, kitchen, pantry and hospital, then see how ready the replacements are. Nobody plans to do this overnight; it is a test of what fossil fuels do today.

- **Chapter 4, Your town:** start with a poor village and choose what to build every 10 years: clean water, a clinic, a school, a road, a power station. Watch it grow into a town, then see what happens if coal, oil and gas are switched off. Every rule is in [TOWN-RULES.md](TOWN-RULES.md).

Quiet music and scene sounds follow what is on screen. They are made in code (`src/sound/`), with no recordings, and the speaker button turns them off.

All facts and sources are in [FACT-SHEET.md](FACT-SHEET.md).

## Run it

```bash
npm install
npm run dev
```

`npm test` runs the tests. `npm run build` writes the finished site to `dist/`.

## Publish it

In the repository, open Settings, Pages, and set Source to "GitHub Actions". After that, every push to `main` runs the tests, builds the site and publishes it. If a test fails, the live site stays as it was.
