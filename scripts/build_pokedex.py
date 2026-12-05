"""Build data/pokedex.json and data/type-chart.json from PokeAPI's public CSV files.

Usage:
    python scripts/build_pokedex.py            # downloads the CSVs into ./.pokeapi-cache
    python scripts/build_pokedex.py --offline  # reuses the cached CSVs

Output (relative to the repo root):
    data/pokedex.json     1,025 species + 77 alternate forms whose typing differs
                          (spriteId = PokeAPI pokemon id: the dex number for species,
                          10000+ for forms; used for sprite image URLs)
    data/type-chart.json  modern (Gen 6+) 18x18 type chart

This is the same logic used for the Google Sheets trackers, which were
audited row by row against this output.
"""
import csv
import json
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, ".pokeapi-cache")
DATA = os.path.join(ROOT, "data")
BASE_URL = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/"
FILES = ["pokemon_species", "pokemon_species_names", "pokemon_types", "types", "type_efficacy", "pokemon"]
MAX_SPECIES = 1025
TYPE_ORDER = ["Normal", "Fire", "Water", "Electric", "Grass", "Ice", "Fighting", "Poison", "Ground",
              "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy"]

# Evolutions that only come from a regional form. They are removed from the
# normal species' "evolves into" list and added to the regional form's list.
REGION_EXCLUSIVE = {
    "Perrserker": "Galarian", "Sirfetch’d": "Galarian", "Mr. Rime": "Galarian",
    "Cursola": "Galarian", "Obstagoon": "Galarian", "Runerigus": "Galarian",
    "Clodsire": "Paldean", "Overqwil": "Hisuian", "Sneasler": "Hisuian",
}
# Regional forms that a normal pre-evolution can evolve into.
EXTRA_EVOLUTIONS = {
    "Pikachu": ["Raichu (Alolan)"], "Pichu": ["Raichu (Alolan)"], "Exeggcute": ["Exeggutor (Alolan)"],
    "Cubone": ["Marowak (Alolan)"], "Koffing": ["Weezing (Galarian)"], "Mime Jr.": ["Mr. Mime (Galarian)"],
    "Cyndaquil": ["Typhlosion (Hisuian)"], "Quilava": ["Typhlosion (Hisuian)"],
    "Oshawott": ["Samurott (Hisuian)"], "Dewott": ["Samurott (Hisuian)"],
    "Rowlet": ["Decidueye (Hisuian)"], "Dartrix": ["Decidueye (Hisuian)"],
    "Petilil": ["Lilligant (Hisuian)"], "Rufflet": ["Braviary (Hisuian)"],
    "Goomy": ["Sliggoo (Hisuian)", "Goodra (Hisuian)"], "Bergmite": ["Avalugg (Hisuian)"],
}
REGIONS = {"alola": "Alolan", "galar": "Galarian", "hisui": "Hisuian", "paldea": "Paldean"}
# Permanent non-regional forms worth listing when their typing differs.
OTHER_FORM_PREFIXES = ["rotom-", "wormadam-", "oricorio-", "shaymin-sky", "hoopa-unbound", "calyrex-",
                       "necrozma-dusk", "necrozma-dawn", "urshifu-rapid", "ogerpon-"]
# Battle-only or cosmetic forms are skipped.
SKIP_PARTS = {"mega", "gmax", "primal", "totem", "zen", "cap", "starter", "tera", "stellar"}


def load(name, offline):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, name + ".csv")
    if not offline or not os.path.exists(path):
        urllib.request.urlretrieve(BASE_URL + name + ".csv", path)
    with open(path, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def main():
    offline = "--offline" in sys.argv
    t = {name: load(name, offline) for name in FILES}

    names = {}
    for r in t["pokemon_species_names"]:
        sid = int(r["pokemon_species_id"])
        if r["local_language_id"] == "9" and sid <= MAX_SPECIES:
            names[sid] = r["name"]
    species = {int(r["id"]): r for r in t["pokemon_species"] if int(r["id"]) <= MAX_SPECIES}
    type_name = {r["id"]: r["identifier"].capitalize() for r in t["types"]}

    poke_types = {}
    for r in t["pokemon_types"]:
        poke_types.setdefault(int(r["pokemon_id"]), {})[int(r["slot"])] = type_name[r["type_id"]]

    # Evolution line = the base (no evolves_from) species of the chain with the lowest id.
    chain_bases = {}
    for sid, r in species.items():
        if not r["evolves_from_species_id"]:
            chain_bases.setdefault(r["evolution_chain_id"], []).append(sid)
    line_of = {sid: names[min(chain_bases[r["evolution_chain_id"]])] for sid, r in species.items()}

    kids = {}
    for sid, r in species.items():
        if r["evolves_from_species_id"]:
            kids.setdefault(int(r["evolves_from_species_id"]), []).append(sid)

    def descendants(sid):
        out = []
        for k in sorted(kids.get(sid, [])):
            out.append(k)
            out += descendants(k)
        return out

    # Alternate forms whose typing differs from the species' default form.
    forms = []
    for p in t["pokemon"]:
        pid, sid, ident = int(p["id"]), int(p["species_id"]), p["identifier"]
        if pid < 10000 or sid > MAX_SPECIES:
            continue
        parts = ident.split("-")
        if any(x in SKIP_PARTS for x in parts):
            continue
        label, region = None, None
        for key, adj in REGIONS.items():
            if key in parts:
                region = adj
                rest = [x for x in parts[parts.index(key) + 1:] if x not in ("standard", "breed")]
                label = adj + (" " + " ".join(x.capitalize() for x in rest) if rest else "")
        if not label:
            if any(ident.startswith(e) for e in OTHER_FORM_PREFIXES):
                label = " ".join(x.capitalize() for x in ident[len(parts[0]) + 1:].split("-"))
            else:
                continue
        if poke_types[pid] == poke_types[sid]:
            continue
        forms.append({"pid": pid, "sid": sid, "region": region,
                      "name": f"{names[sid]} ({label})", "types": poke_types[pid]})
    form_names = {f["name"] for f in forms}

    dex = []
    for sid in range(1, MAX_SPECIES + 1):
        n = names[sid]
        evo = [names[k] for k in descendants(sid)]
        if n != "Mime Jr.":
            evo = [x for x in evo if x not in REGION_EXCLUSIVE]
        evo += EXTRA_EVOLUTIONS.get(n, [])
        ty = poke_types[sid]
        dex.append({"id": sid, "name": n, "species": n, "form": None, "evolutionLine": line_of[sid],
                    "type1": ty[1], "type2": ty.get(2), "evolvesInto": evo, "spriteId": sid})
    for f in forms:
        evo = []
        if f["region"]:
            for k in descendants(f["sid"]):
                kn = names[k]
                if f"{kn} ({f['region']})" in form_names:
                    evo.append(f"{kn} ({f['region']})")
                elif REGION_EXCLUSIVE.get(kn) == f["region"]:
                    evo.append(kn)
        base = names[f["sid"]]
        dex.append({"id": f["sid"], "name": f["name"], "species": base,
                    "form": f["name"][len(base) + 2:-1], "evolutionLine": line_of[f["sid"]],
                    "type1": f["types"][1], "type2": f["types"].get(2), "evolvesInto": evo,
                    "spriteId": f["pid"]})

    chart = {a: {d: 1.0 for d in TYPE_ORDER} for a in TYPE_ORDER}
    for r in t["type_efficacy"]:
        a, d = type_name[r["damage_type_id"]], type_name[r["target_type_id"]]
        if a in chart and d in chart[a]:
            chart[a][d] = int(r["damage_factor"]) / 100

    os.makedirs(DATA, exist_ok=True)
    with open(os.path.join(DATA, "pokedex.json"), "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False) for e in dex) + "\n]\n")
    with open(os.path.join(DATA, "type-chart.json"), "w", encoding="utf-8") as f:
        json.dump({"types": TYPE_ORDER, "note": "chart[attackingType][defendingType] = damage multiplier",
                   "chart": chart}, f, ensure_ascii=False, indent=1)
    print(f"pokedex.json: {len(dex)} entries ({MAX_SPECIES} species + {len(forms)} forms)")


if __name__ == "__main__":
    main()
