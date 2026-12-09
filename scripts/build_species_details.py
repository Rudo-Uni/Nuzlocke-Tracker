"""Build data/species-details.json: base stats and evolutions for every species.

Used by the Pokédex page. Normal forms only (regional and other alternate
forms are left out, except to say which form evolves, e.g. Galarian Meowth
into Perrserker).

Usage:
    python scripts/build_species_details.py            # downloads the CSVs into ./.pokeapi-cache
    python scripts/build_species_details.py --offline  # reuses the cached CSVs

Also writes data/form-stats.json: base stats of the alternate forms in the
tracker Pokédex (regional forms, Rotom, Ogerpon's masks...), keyed by their
Pokédex name, from the same stats file:
    {"Linoone (Galarian)": [78, 70, 61, 50, 61, 100], ...}

Output: data/species-details.json, keyed by national dex number:
    {"1": {"stats": [45, 49, 49, 65, 65, 45],
           "evolutions": [{"to": 2, "how": ["Level 16"]}]}, ...}
    stats: HP, Attack, Defense, Sp. Atk, Sp. Def, Speed
    how:   ways to evolve, in plain English (any one of them works), as in the
           main-series games. Fan games sometimes change these.
"""
import csv
import json
import os
import sys
import urllib.request
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, ".pokeapi-cache")
DATA = os.path.join(ROOT, "data")
BASE_URL = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/"
FILES = ["pokemon_species", "pokemon_stats", "pokemon_evolution", "pokemon_forms", "item_names",
         "move_names", "location_names", "type_names"]
ENGLISH = "9"
MAX_SPECIES = 1025
REGIONS = {"7": "Alola", "8": "Galar", "9": "Hisui", "10": "Paldea"}
FORM_ADJECTIVES = {"alola": "Alolan", "galar": "Galarian", "hisui": "Hisuian", "paldea": "Paldean"}
TIMES = {"day": "during the day", "night": "at night", "dusk": "at dusk", "full-moon": "during a full moon"}
SPECIAL_ROCK = {"470": "near a Moss Rock", "471": "near an Ice Rock"}  # Leafeon, Glaceon


def load(name, offline):
    path = os.path.join(CACHE, f"{name}.csv")
    if not offline or not os.path.exists(path):
        os.makedirs(CACHE, exist_ok=True)
        req = urllib.request.Request(BASE_URL + f"{name}.csv", headers={"User-Agent": "nuzlocke-tracker-build"})
        with urllib.request.urlopen(req) as r, open(path, "wb") as f:
            f.write(r.read())
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def english(rows, key):
    out = {}
    for r in rows:
        lang = r.get("local_language_id")
        if lang == ENGLISH:
            out[r[key]] = r["name"]
    return out


def describe(r, n):
    """One evolution row as a short sentence, e.g. "Level 16" or "Trade holding Metal Coat"."""
    item = n["items"].get(r["trigger_item_id"], "")
    held = n["items"].get(r["held_item_id"], "")
    move = n["moves"].get(r["known_move_id"], "")
    used = n["moves"].get(r["used_move_id"], "")
    t = r["evolution_trigger_id"]
    count = r["minimum_move_count"]

    if t == "1" or t == "10":
        base = f"Level {r['minimum_level']}" if r["minimum_level"] else "Level up"
        if t == "10":
            base += " in battle"
    elif t == "2":
        base = "Trade"
    elif t == "3":
        base = f"Use {item}"
    elif t == "4":
        return "Appears in your party when Nincada evolves at level 20, if you have a spare party slot and a Poké Ball"
    elif t == "5":
        return "Spin around while it holds a Sweet"
    elif t == "6":
        return "Train it in the Tower of Darkness"
    elif t == "7":
        return "Train it in the Tower of Waters"
    elif t == "8":
        return "Land 3 critical hits in one battle"
    elif t == "9":
        return f"Lose at least {r['minimum_damage_taken']} HP, then walk under the rock arch in the Dusty Bowl"
    elif t == "11":
        return f"Use {used} in Agile Style {count} times"
    elif t == "12":
        return f"Use {used} in Strong Style {count} times"
    elif t == "13":
        return f"Lose at least {r['minimum_damage_taken']} HP from recoil without fainting"
    elif t == "14":
        return f"Use {used} {count} times, then level up"
    elif t == "15":
        return "Defeat 3 Bisharp that hold a Leader's Crest, then level up"
    elif t == "16":
        return "Collect 999 Gimmighoul Coins, then level up"
    elif t == "17":
        return "Feed it 400 Meltan Candy (Pokémon GO)"
    else:
        base = "Special method"

    extra = []
    if held:
        extra.append(f"holding {held}")
    if r["trade_species_id"]:
        extra.append(f"for {n['species'][r['trade_species_id']]}")
    if r["minimum_happiness"]:
        extra.append("with high friendship")
    if r["minimum_beauty"]:
        extra.append("with high Beauty")
    if r["minimum_affection"]:
        extra.append("with high affection")
    if move:
        extra.append(f"knowing {move}")
    if r["known_move_type_id"]:
        extra.append(f"knowing a {n['types'][r['known_move_type_id']]}-type move")
    if r["relative_physical_stats"] != "":
        extra.append({"1": "with Attack higher than Defense", "-1": "with Attack lower than Defense",
                      "0": "with Attack equal to Defense"}[r["relative_physical_stats"]])
    if r["party_species_id"]:
        extra.append(f"with {n['species'][r['party_species_id']]} in the party")
    if r["party_type_id"]:
        extra.append(f"with a {n['types'][r['party_type_id']]}-type Pokémon in the party")
    if r["gender_id"]:
        extra.append("(female)" if r["gender_id"] == "1" else "(male)")
    if r["time_of_day"]:
        extra.append(TIMES[r["time_of_day"]])
    if r["needs_overworld_rain"] == "1":
        extra.append("while it's raining")
    if r["turn_upside_down"] == "1":
        extra.append("while holding the console upside down")
    if r["near_special_rock"] == "1":
        extra.append(SPECIAL_ROCK.get(r["evolved_species_id"], "near a special rock"))
    if r["minimum_steps"]:
        extra.append(f"after walking {int(r['minimum_steps']):,} steps with it following you")
    if r["needs_multiplayer"] == "1":
        extra.append("while in the Union Circle with another player")
    if r["region_id"]:
        extra.append(f"in {REGIONS.get(r['region_id'], 'a certain region')}")
    return " ".join([base] + extra)


def main():
    offline = "--offline" in sys.argv
    t = {name: load(name, offline) for name in FILES}
    pokedex = json.load(open(os.path.join(DATA, "pokedex.json"), encoding="utf-8"))
    names = {str(p["id"]): p["name"] for p in pokedex if not p["form"]}
    n = {
        "species": names,
        "items": english(t["item_names"], "item_id"),
        "moves": english(t["move_names"], "move_id"),
        "types": english(t["type_names"], "type_id"),
    }
    locations = {}
    for r in t["location_names"]:
        if r["local_language_id"] == ENGLISH:
            locations[r["location_id"]] = r["name"]
    forms = {r["id"]: r for r in t["pokemon_forms"]}

    # Base stats (pokemon id = species id for the normal form).
    stats = defaultdict(lambda: [0] * 6)
    for r in t["pokemon_stats"]:
        if int(r["pokemon_id"]) <= MAX_SPECIES and 1 <= int(r["stat_id"]) <= 6:
            stats[r["pokemon_id"]][int(r["stat_id"]) - 1] = int(r["base_stat"])

    evolves_from = {r["id"]: r["evolves_from_species_id"] for r in t["pokemon_species"]
                    if r["evolves_from_species_id"] and int(r["id"]) <= MAX_SPECIES}

    # Group evolution rows by the species they evolve into.
    by_target = defaultdict(list)
    for r in t["pokemon_evolution"]:
        by_target[r["evolved_species_id"]].append(r)

    evolutions = defaultdict(list)
    for to, frm in evolves_from.items():
        rows = by_target.get(to, [])
        # Chance per game: Wurmple -> Silcoon is 50%; Tandemaus -> Maushold is 99% + 1% (two
        # looks), which is just "always".
        chance = defaultdict(int)
        for r in rows:
            if r["percentage_chance"]:
                chance[r["version_group_id"]] += int(r["percentage_chance"])
        # Normal forms only: skip evolutions into regional forms (Pikachu -> Alolan Raichu).
        kept = []
        for r in rows:
            f = forms.get(r["evolved_pokemon_form_id"])
            if f and int(f["pokemon_id"]) > MAX_SPECIES:
                continue
            kept.append(r)
        texts, places, has_rock = [], [], any(r["near_special_rock"] == "1" for r in kept)
        for r in kept:
            # Places that change per game (Magnezone: Mt. Coronet, Chargestone Cave, ...) are
            # gathered into one line. Leafeon/Glaceon rows name the rock instead of the place.
            if r["location_id"] and r["evolution_trigger_id"] == "1" and r["near_special_rock"] != "1":
                if not has_rock:
                    places.append(locations.get(r["location_id"], "a special place"))
                continue
            text = describe(r, n)
            required = forms.get(r["required_pokemon_form_id"])
            if required and int(required["pokemon_id"]) > MAX_SPECIES:
                adj = FORM_ADJECTIVES.get(required["form_identifier"], required["form_identifier"].title())
                text += f" (only {adj} {names[frm]})"
            pct = chance.get(r["version_group_id"])
            if pct and pct < 100:
                text += f" ({pct}% chance, decided at random when it's caught)"
            if text not in texts:
                texts.append(text)
        if places:
            unique = list(dict.fromkeys(places))
            where = unique[0] if len(unique) == 1 else ", ".join(unique[:-1]) + " or " + unique[-1]
            texts.append(f"Level up at {where}")
        if not texts:
            texts = ["Special method"]
        evolutions[frm].append({"to": int(to), "how": texts})

    out = {}
    for i in range(1, MAX_SPECIES + 1):
        key = str(i)
        entry = {"stats": stats[key]}
        if evolutions.get(key):
            entry["evolutions"] = sorted(evolutions[key], key=lambda e: e["to"])
        out[key] = entry
        if 0 in entry["stats"]:
            sys.exit(f"Missing stats for #{i}")

    path = os.path.join(DATA, "species-details.json")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("{\n" + ",\n".join(f'"{k}": {json.dumps(v, ensure_ascii=False)}' for k, v in out.items()) + "\n}\n")
    total = sum(len(v.get("evolutions", [])) for v in out.values())
    print(f"Wrote {len(out)} species, {total} evolutions to {path}")

    # Alternate forms: their own stats, by PokeAPI pokemon id (the Pokédex spriteId).
    by_pokemon = defaultdict(lambda: [0] * 6)
    for r in t["pokemon_stats"]:
        if 1 <= int(r["stat_id"]) <= 6:
            by_pokemon[r["pokemon_id"]][int(r["stat_id"]) - 1] = int(r["base_stat"])
    form_stats = {}
    for p in pokedex:
        if not p["form"]:
            continue
        values = by_pokemon.get(str(p["spriteId"]))
        if not values or 0 in values:
            sys.exit(f"Missing stats for {p['name']} (pokemon id {p['spriteId']})")
        form_stats[p["name"]] = values
    path = os.path.join(DATA, "form-stats.json")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        lines = (f"{json.dumps(k, ensure_ascii=False)}: {json.dumps(v)}" for k, v in form_stats.items())
        f.write("{\n" + ",\n".join(lines) + "\n}\n")
    print(f"Wrote {len(form_stats)} form stats to {path}")


if __name__ == "__main__":
    main()
