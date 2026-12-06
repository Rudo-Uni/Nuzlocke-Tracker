"""Build data/abilities.json and data/natures.json from PokeAPI's public CSV files.

Usage:
    python scripts/build_lookups.py            # downloads the CSVs into ./.pokeapi-cache
    python scripts/build_lookups.py --offline  # reuses the cached CSVs

Output (relative to the repo root):
    data/abilities.json  every main-series ability:
        {"name": "Intimidate", "gen": 3, "effect": "..."}
        effect: what it does, in plain English (PokeAPI's short effect; current
        games). Both supported games use modern abilities: the Randolocke is
        built on pokeemerald-expansion and randomizes abilities from every gen.
    data/natures.json    the 25 natures: {"name": "Adamant", "up": "Attack", "down": "Sp. Atk"}
        (up/down are null for the 5 neutral natures, which get "neutral": the
        stat whose square they sit on in the usual grid, e.g. Hardy = Attack)
"""
import csv
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, ".pokeapi-cache")
DATA = os.path.join(ROOT, "data")
BASE_URL = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/"
FILES = ["abilities", "ability_names", "ability_prose", "ability_flavor_text", "natures", "nature_names"]
ENGLISH = "9"
STATS = {"2": "Attack", "3": "Defense", "4": "Sp. Atk", "5": "Sp. Def", "6": "Speed"}


def load(name, offline):
    path = os.path.join(CACHE, f"{name}.csv")
    if not offline or not os.path.exists(path):
        os.makedirs(CACHE, exist_ok=True)
        req = urllib.request.Request(BASE_URL + f"{name}.csv", headers={"User-Agent": "nuzlocke-tracker-build"})
        with urllib.request.urlopen(req) as r, open(path, "wb") as f:
            f.write(r.read())
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def clean_effect(text):
    """PokeAPI marks links like [Ghost]{type:ghost} or []{move:spikes}: keep just the words."""
    def repl(m):
        if m.group(1):
            return m.group(1)
        return m.group(3).replace("-", " ").title()
    text = re.sub(r"\[([^\]]*)\]\{([a-z]+):([a-z0-9-]+)\}", repl, text)
    return " ".join(text.split())


def main():
    offline = "--offline" in sys.argv
    t = {name: load(name, offline) for name in FILES}

    names = {r["ability_id"]: r["name"] for r in t["ability_names"] if r["local_language_id"] == ENGLISH}
    effects = {r["ability_id"]: r["short_effect"] for r in t["ability_prose"] if r["local_language_id"] == ENGLISH}
    latest = {}
    for r in t["ability_flavor_text"]:
        if r["language_id"] != ENGLISH:
            continue
        if int(r["version_group_id"]) >= int(latest.get(r["ability_id"], ("0", ""))[0]):
            latest[r["ability_id"]] = (r["version_group_id"], r["flavor_text"])

    abilities = []
    for r in t["abilities"]:
        if r["is_main_series"] != "1":
            continue
        i = r["id"]
        effect = effects.get(i) or latest.get(i, ("", ""))[1]
        if not effect:
            sys.exit(f"No description for ability {names.get(i, i)}")
        abilities.append({"name": names[i], "gen": int(r["generation_id"]), "effect": clean_effect(effect)})
    abilities.sort(key=lambda a: a["name"])

    nature_names = {r["nature_id"]: r["name"] for r in t["nature_names"] if r["local_language_id"] == ENGLISH}
    natures = []
    for r in t["natures"]:
        neutral = r["increased_stat_id"] == r["decreased_stat_id"]
        entry = {
            "name": nature_names[r["id"]],
            "up": None if neutral else STATS[r["increased_stat_id"]],
            "down": None if neutral else STATS[r["decreased_stat_id"]],
        }
        if neutral:
            entry["neutral"] = STATS[r["increased_stat_id"]]  # its square on the usual nature grid
        natures.append(entry)
    natures.sort(key=lambda n: n["name"])

    for filename, rows in (("abilities.json", abilities), ("natures.json", natures)):
        path = os.path.join(DATA, filename)
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            f.write("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n]\n")
        print(f"Wrote {len(rows)} entries to {path}")


if __name__ == "__main__":
    main()
