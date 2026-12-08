"""Add Infinite Fusion's own base stats to data/infinite-fusion-dex.json.

Infinite Fusion keeps some older stats (Pikachu's Sp. Def is 40, not 50;
Aegislash, Cresselia and Pumpkaboo differ too), so fusion stats are worked out
from the game's own numbers, read from its species data file.

The game stores Data/species.dat XOR-scrambled with a short key (see
Data/Scripts/001_Technical/000_Encryption.rb); the key is read from that
script, so this keeps working if it changes. The result is Ruby Marshal data.

Usage:
    python scripts/build_if_stats.py "path/to/InfiniteFusion"

Adds "stats": [HP, Attack, Defense, Sp. Atk, Sp. Def, Speed] to every entry,
matched by the game's dex number. Entries the installed game doesn't have
(the wiki lists a few from newer versions) get no stats, so the tracker
shows none for them instead of guessing.
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ruby_marshal import loads  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEX = os.path.join(ROOT, "data", "infinite-fusion-dex.json")
STATS = ["HP", "ATTACK", "DEFENSE", "SPECIAL_ATTACK", "SPECIAL_DEFENSE", "SPEED"]


def game_key(game):
    src = open(os.path.join(game, "Data", "Scripts", "001_Technical", "000_Encryption.rb"), encoding="utf-8").read()
    body = re.search(r"ENCRYPTION_KEY\s*=\s*\[([^\]]*)\]", src).group(1)
    return [int(x, 16) for x in re.findall(r"0x[0-9A-Fa-f]+", body)]


def species_stats(game):
    raw = open(os.path.join(game, "Data", "species.dat"), "rb").read()
    key = game_key(game)
    data = loads(bytes(b ^ key[i % len(key)] for i, b in enumerate(raw)))
    stats = {}
    for k, sp in data.items():
        if not isinstance(k, str):
            continue  # entries are listed by both symbol and number
        iv = sp.ivars
        if iv.get("@form", 0):
            continue
        base = iv["@base_stats"]
        stats[iv["@id_number"]] = [base[s] for s in STATS]
    return stats


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    stats = species_stats(sys.argv[1])
    dex = json.load(open(DEX, encoding="utf-8"))
    missing = []
    for e in dex:
        if e["id"] in stats:
            e["stats"] = stats[e["id"]]
        else:
            e.pop("stats", None)
            missing.append(e["name"])
    # Same layout as build_if_dex.py writes: one Pokémon per line.
    with open(DEX, "w", encoding="utf-8", newline="\n") as f:
        f.write("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False) for e in dex) + "\n]\n")
    print(f"Stats for {len(dex) - len(missing)} of {len(dex)} entries.")
    if missing:
        print("No stats found for:", ", ".join(missing))


if __name__ == "__main__":
    main()
