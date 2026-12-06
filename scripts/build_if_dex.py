"""Build data/infinite-fusion-dex.json: Infinite Fusion's own dex numbers.

Infinite Fusion numbers Pokémon its own way: Gen 1-2 match the national dex,
but everything after that has a new number. Fusion sprite sheets in the game
folder are named by these numbers (head number = sheet, body number = square),
so the tracker needs the name -> number list to find a fusion's sprite.

Source: the Pokédex tables on the Infinite Fusion wiki (every page uses the
same numbers). Checked against the base sprite sheets in the game folder.

Usage:
    python scripts/build_if_dex.py ["path/to/Pokemon Infinite Fusion"]

    With the game folder, fusion name parts are (re)read from the game's
    SplitNames.rb. Without it, the name parts already in the JSON are kept.

Output: data/infinite-fusion-dex.json
    [{"id": 365, "name": "Litwick", "form": null, "type1": "Ghost", "type2": "Fire"}, ...]
    Names use the tracker Pokédex spelling. Forms with their own number get
    "Name (Form)", e.g. "Oricorio (Pom-Pom Style)". Types are the game's own:
    they sometimes differ from the main series (Magnemite is Steel/Electric),
    and a fusion's typing depends on the order.
    "prefix"/"suffix": the game's name parts. A fusion's name is the head's
    prefix + the body's suffix (Lit + chum = Litchum).
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
API = "https://infinitefusion.fandom.com/api.php"
PAGES = ["Pokédex/Hoenn/Classic", "Pokédex/Kanto/Classic", "Pokédex/Remix"]

# Wiki spelling -> tracker Pokédex spelling, where they differ.
RENAMES = {
    "Nidoran F": "Nidoran♀", "Nidoran M": "Nidoran♂",
    "Farfetch'd": "Farfetch’d",
}
# Forms the game has that the tracker Pokédex doesn't list separately (same
# types as the base form). Kept under the wiki's name.
EXTRA_FORMS = {"Tornadus (Therian)", "Thundurus (Therian)", "Landorus (Therian)"}


TYPES = {"Normal", "Fire", "Water", "Electric", "Grass", "Ice", "Fighting", "Poison", "Ground",
         "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy"}


def fetch(page):
    query = urllib.parse.urlencode({"action": "parse", "page": page, "prop": "wikitext", "format": "json"})
    req = urllib.request.Request(f"{API}?{query}", headers={"User-Agent": "nuzlocke-tracker-build"})
    with urllib.request.urlopen(req) as r:
        return json.load(r)["parse"]["wikitext"]["*"]


SPLIT_NAMES = os.path.join("Data", "Scripts", "052_InfiniteFusion", "Fusion", "Data", "SplitNames.rb")


def split_names(game, dex, out):
    """{IF number: (prefix, suffix)} from the game's SplitNames.rb.

    The game keeps name parts by national dex number, with a table from its own
    numbers to national ones. That table is missing the newest Pokémon (the game
    then picks the wrong row: Pikachu + Gastrodon becomes "Pikatelle"), so those
    are looked up by species instead.
    """
    path = os.path.join(game, SPLIT_NAMES)
    if not os.path.exists(path):
        path = os.path.join(game, "InfiniteFusion", SPLIT_NAMES)
    text = open(path, encoding="utf-8").read()
    parts = re.findall(r'\["([^"]*)", "([^"]*)"\]', text)
    mapping = {int(a): int(b) for a, b in re.findall(r"(\d+) => (\d+)", text)}
    national = {p["name"]: p["id"] for p in dex if not p["form"]}
    names = {}
    for r in out:
        if r["id"] <= 251:
            nat = r["id"]
        elif r["id"] in mapping:
            nat = mapping[r["id"]]
        else:
            base = r["name"].split(" (")[0]
            nat = national[base]
            print(f"  not in the game's table, using {base} (national #{nat}): {r['name']}")
        names[r["id"]] = parts[nat]
    return names


def main():
    dex = json.load(open(os.path.join(DATA, "pokedex.json"), encoding="utf-8"))
    by_lower = {p["name"].lower(): p["name"] for p in dex if not p["form"]}

    rows = {}
    for page in PAGES:
        text = fetch(page)
        for m in re.finditer(r"\{\{PokedexTable/Data\|([^}]*)\}\}", text):
            parts = m.group(1).split("|")
            if not parts[0].strip().isdigit():
                continue
            num = int(parts[0])
            base = RENAMES.get(parts[2].strip(), parts[2].strip())
            base = by_lower.get(base.lower(), base)
            form = parts[3].strip() or None
            type1 = parts[4].strip()
            type2 = parts[5].strip() if len(parts) > 5 and parts[5].strip() in TYPES else None
            if type1 not in TYPES:
                sys.exit(f"Bad type for #{num}: {type1!r}")
            entry = {"id": num, "name": f"{base} ({form})" if form else base, "base": base, "form": form,
                     "type1": type1, "type2": type2}
            if num in rows and rows[num]["name"] != entry["name"]:
                sys.exit(f"Pages disagree on #{num}: {rows[num]['name']} vs {entry['name']}")
            rows[num] = entry

    out = [rows[i] for i in sorted(rows)]
    unknown = [r["name"] for r in out if r["base"].lower() not in by_lower and r["name"] not in EXTRA_FORMS]
    for r in out:
        if r["name"] in EXTRA_FORMS:
            r["form"] = r["name"][r["name"].index("(") + 1:-1]
        del r["base"]
    if unknown:
        sys.exit(f"Names not in the tracker Pokédex (add to RENAMES): {unknown}")
    if [r["id"] for r in out] != list(range(1, len(out) + 1)):
        sys.exit("Numbers are not a continuous 1..N list")

    path = os.path.join(DATA, "infinite-fusion-dex.json")
    if len(sys.argv) > 1:
        names = split_names(sys.argv[1], dex, out)
    else:
        old = {r["id"]: r for r in json.load(open(path, encoding="utf-8"))} if os.path.exists(path) else {}
        names = {i: (r["prefix"], r["suffix"]) for i, r in old.items() if "prefix" in r}
    for r in out:
        if r["id"] in names:
            r["prefix"], r["suffix"] = names[r["id"]]
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in out) + "\n]\n")
    print(f"Wrote {len(out)} entries to {path}")


if __name__ == "__main__":
    main()
