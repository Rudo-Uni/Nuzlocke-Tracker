# Nuzlocke Tracker

A website for tracking Nuzlocke runs. It covers two games:

- **Emerald Randolocke**: encounters, evolutions, typing, duplicate check, party, and a battle helper (enemy weaknesses, who to send in and who to keep out, shared party weaknesses).
- **Pokémon Infinite Fusion**: encounters with fusions (head + body), fusion names and types worked out the way the game does (Litwick + Smoochum = Litchum, Ghost/Psychic), battle helper (enemy head + body), party cards, filters and custom locations. Shows the game's own fusion sprites, loaded from the game's sprite server. Optionally (Chrome or Edge) point the tracker at your Infinite Fusion folder instead, for exact sprites that also work offline (read from the folder, never uploaded).

The **Pokédex** page (button at the top) looks up any Pokémon (normal forms): sprite, types, base stats, and its whole evolution family with how each evolution happens (level, stone, trade, friendship and so on). Click a Pokémon in the family to open it.

Hover over a Pokémon in your party, or over any sprite in the encounter list (or tab to it), to see its weaknesses (4× first, then 2×), resistances and immunities, what its types hit for 2×, and its base stats (regional and other forms such as Galarian Linoone or Paldean Tauros have their own; `scripts/build_species_details.py` writes them to `data/form-stats.json`). In Infinite Fusion, base stats are the game's own (a few differ from the main series), and a fusion's stats are combined the way the game does it: the head leads HP, Sp. Atk and Sp. Def, the body leads Attack, Defense and Speed. In Infinite Fusion the head and body evolve separately: each box has its own Evolve button, using the game's own evolutions (they differ from the main series, e.g. Haunter evolves at level 40 or with a Linking Cord). The game's stats and evolutions are read from its files with `python scripts/build_if_game_data.py "path/to/InfiniteFusion"`.

The **Box** page shows every Pokémon still with you (Alive or Boxed) as compact cards with sprite, types and base stats, so the whole box fits on one screen. Filter by status or type, sort by catch order, stat total or name, click a card to add it to your team or take it out (a Boxed Pokémon is marked Alive as it joins), and evolve straight from the card (fusions: head and body separately). Your team and the party weakness check sit beside it, so you can see what a swap does.

The Pokédex page also has a **Lookup** panel: search any ability by name or by what it does ("paralyze" finds Static), and a nature grid showing which stat each nature raises and lowers.

Each person's runs are saved in their own browser. **Export** saves a run to a file and **Import** loads it back. Import also reads saves from the old Infinite Fusion tracker page.

## Using it

Open the site address in Chrome or Edge. To get it as an app with its own icon, use the install button at the right of the address bar.

When a new version is published, the tracker shows a **"A new version is available"** banner. Click **Update now** and it reloads with the new version. Runs are kept.

## Working on it

You need [Node.js](https://nodejs.org/) (LTS).

```
npm install      # once, to download the libraries
npm run dev      # run it locally at http://localhost:5173 with live reload
npm test         # run the automated tests
npm run build    # build the site into dist/
```

### Publishing an update

Push to the `main` branch on GitHub. The workflow in `.github/workflows/deploy.yml` then runs the tests, builds the site and publishes it to GitHub Pages. If a test fails, nothing is published.

Bump `version` in `package.json` for each release. It's shown at the bottom of the page, so you and your friend can see which version is running.

### First-time GitHub setup

1. Create an empty repository on GitHub (for example `nuzlocke-tracker`).
2. Push this folder to it.
3. On GitHub, open the repository's **Settings → Pages** and set **Source** to **GitHub Actions**.
4. After the first run finishes (under the **Actions** tab), the site is at `https://<your-username>.github.io/<repo-name>/`.

## Project layout

| Path | What it is |
|---|---|
| `data/` | Pokédex, type chart, locations and game info (see `DATA-README.md`). |
| `tests/expected-results.json` | Known-good answers; the tests in `src/lib/*.test.ts` check the code against them. |
| `scripts/build_pokedex.py` | Rebuilds `data/pokedex.json` and `data/type-chart.json` from PokéAPI. |
| `src/lib/` | All the rules: type maths (`battle.ts`), evolutions and duplicates (`evolution.ts`), runs, saving and import/export (`runs.ts`). No screen code. |
| `src/components/` | The screens: encounter table, party, battle helper, new-run form, update banner. |
| `src/App.tsx` | Puts it together: run picker, tabs, saving. |

After changing anything in `data/`, run `npm test`. It checks the whole Pokédex, not just a few rows.
