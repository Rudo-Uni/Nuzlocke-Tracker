# Nuzlocke tracker data pack

Everything worked out while building the Google Sheets trackers and the Infinite Fusion tracker page, packaged for building a tracker website. Covers two games:

- **Emerald Randolocke** (randomized Emerald ROM hack): full tracker with types, evolutions and battle help.
- **Pokémon Infinite Fusion**: tracker with fusions (head + body). Fusion types are worked out from the head and body, so the battle helper works too.

## What's in here

| File | What it holds |
|---|---|
| `data/pokedex.json` | 1,102 entries: all 1,025 species plus 77 alternate forms whose typing differs (Alolan, Galarian, Hisuian, Paldean, Rotom appliances, Oricorio styles, Ogerpon masks and so on). Each entry has name, species, form, evolution line, both types and what it can evolve into. Audited row by row against the Google Sheet. |
| `data/type-chart.json` | Modern 18×18 type chart. `chart[attacker][defender]` gives the damage multiplier. |
| `data/emerald-randolocke-locations.json` | 64 Hoenn encounter locations in story order, with kind (`wild`, `water`, `gift`) and notes. |
| `data/infinite-fusion-locations.json` | 100 locations in four regions: Kanto (51), Kanto post-game (4), Sevii Islands (13), Johto (32). IDs match the existing tracker page's saved data. |
| `data/infinite-fusion-dex.json` | Infinite Fusion's own dex numbers (594 entries, forms included) with the game's own types and name parts (a fusion is named head prefix + body suffix). Name parts come from the game's SplitNames.rb (`python scripts/build_if_dex.py "path/to/Pokemon Infinite Fusion"`); 22 of the newest Pokémon are missing from the game's number table there, so the script uses their species' entry instead. Gen 1-2 match the national dex; later Pokémon don't. The game's sprite sheets are named by these numbers. Built from the Infinite Fusion wiki and checked against the sprite sheets in the game folder. |
| `data/abilities.json` | Every main-series ability (315) with the generation it came from and what it does in plain English (PokeAPI's short effect, current games). Both games use modern abilities: the Randolocke runs on pokeemerald-expansion and randomizes abilities from every generation. |
| `data/natures.json` | The 25 natures with the stat each raises and lowers by 10%; neutral natures note their square on the usual grid. |
| `data/species-details.json` | Base stats and evolutions for all 1,025 species (normal forms), for the Pokédex page. Each evolution says how it happens in plain English, as in the main-series games (fan games sometimes change methods). Only downloaded when the Pokédex page is opened. |
| `data/games.json` | Per-game settings and notes: features, download link, whether to track types and fusions, known issues. |
| `tests/expected-results.json` | Known-good answers for matchups, Send in, party weakness counts, evolution options and duplicate checks. Use these as automated tests. |
| `scripts/build_pokedex.py` | Rebuilds `pokedex.json` and `type-chart.json` from PokéAPI's public CSVs (`python scripts/build_pokedex.py`). |
| `scripts/build_if_dex.py` | Rebuilds `infinite-fusion-dex.json` from the Infinite Fusion wiki (`python scripts/build_if_dex.py`). |
| `scripts/build_lookups.py` | Rebuilds `abilities.json` and `natures.json` from PokeAPI's CSV files (`python scripts/build_lookups.py`, or `--offline` to reuse the cache). |
| `scripts/build_species_details.py` | Rebuilds `species-details.json` from PokeAPI's CSV files (`python scripts/build_species_details.py`, or `--offline`). |

## Data shapes

**Pokédex entry**
```json
{"id": 37, "name": "Vulpix (Alolan)", "species": "Vulpix", "form": "Alolan",
 "evolutionLine": "Vulpix", "type1": "Ice", "type2": null,
 "evolvesInto": ["Ninetales (Alolan)"]}
```
- `id` is the national dex number of the species (forms share their species' number), so it is not unique. Use `name` as the key.
- `evolutionLine` is the base Pokémon of the family (Pikachu and Raichu both have `"Pichu"`). It drives the duplicate check.
- `evolvesInto` lists every later form, including branches, in order. It is empty for fully evolved Pokémon.

**Location**
```json
{"id": "hoenn_route-111", "order": 19, "name": "Route 111", "region": "Hoenn",
 "kind": "wild", "note": "Desert needs Go-Goggles"}
```
IDs are `slug(region) + "_" + slug(name)`, where slug lowercases and turns every run of non-alphanumeric characters into `-`.

## Tracker rules (Emerald Randolocke)

These are how the sheet behaves. Keep them unless you want different behaviour.

**Encounter row fields:** location, Pokémon (original catch), current form, nickname, status, ability, notes.

1. **Statuses:** Alive, Boxed, Dead, Failed. Count Alive, Boxed and Dead at the top. Dead and Failed rows are greyed out.
2. **Pokémon picker:** searchable over every `name` in the Pokédex. Allow free text with a warning rather than blocking, since the hack can show unusual names.
3. **Current form (evolutions):** blank until the Pokémon evolves. The picker only offers that row's `evolvesInto` list. Warn (orange) if a typed value isn't in it. Keep the original catch so the encounter history stays accurate.
4. **Typing** comes from the current form if set, otherwise the original catch.
5. **Duplicate check:** two catches clash when their `evolutionLine` matches. Use the original catch, not the current form. Regional forms share the line (Vulpix and Alolan Vulpix clash).
6. **Party:** pick up to six from living Pokémon only (status Alive), using the current form's name.

**Battle helper**
- **Enemy lookup:** for a Pokémon, multiply the chart value for each defending type (type2 counts as ×1 when missing). Group attacking types into 4× weak, 2× weak, resists (show ¼ for 0.25) and immune (0). An unknown name shows `?` and leaves the rest blank.
- **Send in:** party members whose type1 or type2 is an attacking type the enemy takes 2× or more from. This uses the member's own types, not its moves.
- **Party weakness check:** for each attacking type, count party members weak to it (≥2×) and members that resist or are immune (<1×). Highlight orange when 2 are weak and red when 3 or more are.

**Known limits:** abilities are ignored (a Levitate Pokémon still shows a Ground weakness). Send in goes by types, not moves.

## Tracker rules (Infinite Fusion)

- **Encounter row fields:** location, head, body (optional, the fused partner), nickname, status, notes, party flag.
- Same statuses as above. Dead or Failed removes the Pokémon from the party.
- Up to six in the party, shown as cards with a two-tone bar for fusions.
- Region filter, status filter (including "Not caught yet"), search across every field, add your own location, start a new run (clear catches, keep added locations).
- No type maths, by choice: fused typing in this game doesn't follow simple rules.
- Pokémon names are free text. Gen 1–9 names can be suggestions, but the game's own roster is smaller.

**Existing saved data** (from the claude.ai tracker page), in case you want to import it:
```json
{"v": 1,
 "e": {"kanto_route-1": {"h": "Pikachu", "b": "Gengar", "k": "Sparky", "s": "Alive", "o": "", "p": true}},
 "custom": [{"id": "c_abc123", "r": "Johto", "n": "My spot", "note": "Added by you", "custom": true}]}
```
`h` = head, `b` = body, `k` = nickname, `s` = status, `o` = notes, `p` = in party. Keys in `e` are location IDs from `infinite-fusion-locations.json`.

## Things learned the hard way

- **Don't link rows by position.** In the sheet, each row's evolution dropdown pointed at the same row on a hidden helper tab, so inserting or sorting rows broke them. In code, key everything by location ID.
- **Check the whole dataset, not a few rows.** A one-row shift in the evolution column once gave every later Pokémon its neighbour's evolutions (the Pawmi bug). Spot checks missed it. Run a full comparison or the tests after any data change.
- **Regional evolutions need a hand-written list.** PokéAPI doesn't say which evolutions only come from a regional form (Perrserker, Sirfetch'd, Mr. Rime, Cursola, Obstagoon, Runerigus, Clodsire, Overqwil, Sneasler), or which normal Pokémon can evolve into a regional one (Pikachu into Alolan Raichu). Both lists are in `build_pokedex.py`.
- **Battle-only forms are left out** on purpose: Megas, Gigantamax, Castform weather, Darmanitan Zen, Meloetta, and Arceus/Silvally item types.

## Location caveats

- **Emerald:** Randolocke keeps Emerald's maps. Postgame areas are left out. Extra legendaries it unlocks before Gym 8 (the Regis, Kyogre/Groudon) can be added as rows if you count them as encounters. "Oldale Town" was added during play and is spelled "Ordale Town" in the sheet; it's corrected here.
- **Infinite Fusion:** names come from the game's map list. The order is only checked against a walkthrough up to Mt. Moon, so the mid-to-late order may differ, and some Sevii and Johto towns may have nothing to catch.

## Sources

- Pokédex and type data: [PokéAPI CSV data](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv)
- Randolocke: [PokéCommunity thread](https://www.pokecommunity.com/threads/pok%C3%A9mon-randolocke-v1-1.537596/)
- Infinite Fusion locations: [Infinite Fusion map](https://infinite-fusion-calculator.com/map), [walkthrough (HackMD)](https://hackmd.io/@pifwalkthrough/PIFwalkthrough)
- Infinite Fusion modes and debug mode: [mode details (HackMD)](https://hackmd.io/-V79idgJS9SSWgE2sgnv2w.md), [debug mode guide (PokémonCoders)](https://www.pokemoncoders.com/pokemon-infinite-fusion-debug-mode/)
