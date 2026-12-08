"""Add Infinite Fusion's own base stats and evolutions to data/infinite-fusion-dex.json.

The game differs from the main series in both:
- stats: some are older (Pikachu's Sp. Def is 40, not 50; Aegislash, Cresselia
  and Pumpkaboo differ too), and fusion stats are worked out from these;
- evolutions: trade evolutions become levels or items (Haunter: level 40 or a
  Linking Cord), Eevee uses stones (Sun Stone -> Espeon), Feebas is level 35...

Everything is read from the game's own data files. Data/species.dat is stored
XOR-scrambled with a short key (Data/Scripts/001_Technical/000_Encryption.rb);
the key is read from that script, so this keeps working if it changes. The
files are Ruby Marshal data.

Usage:
    python scripts/build_if_game_data.py "path/to/InfiniteFusion"

Adds to every entry, matched by the game's dex number:
    "stats": [HP, Attack, Defense, Sp. Atk, Sp. Def, Speed]
    "evolutions": [{"to": "Gardevoir", "how": ["Level 30"]}, ...]  (next stages only)
Entries the installed game doesn't have (the wiki lists a few from newer
versions) get neither, so the tracker shows nothing for them instead of guessing.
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


def load_dat(game, name):
    """A Data/*.dat file: scrambled first (as the game tries it), then plain."""
    raw = open(os.path.join(game, "Data", name), "rb").read()
    key = game_key(game)
    try:
        return loads(bytes(b ^ key[i % len(key)] for i, b in enumerate(raw)))
    except Exception:
        return loads(raw)


def names(data):
    """Symbol -> display name, for items and moves."""
    return {k: v.ivars["@real_name"] for k, v in data.items() if isinstance(k, str)}


def describe(method, param, items, moves):
    """One evolution method in plain English (the methods the game uses)."""
    item = lambda: items.get(str(param), str(param))  # noqa: E731
    match method:
        case "Level" | "Ninjask":
            return f"Level {param}"
        case "Shedinja":
            return f"Level {param} with a free party slot and a Poké Ball"
        case "LevelDay":
            return f"Level {param} in the day"
        case "LevelNight":
            return f"Level {param} at night"
        case "AttackGreater":
            return f"Level {param} with Attack higher than Defense"
        case "DefenseGreater":
            return f"Level {param} with Defense higher than Attack"
        case "AtkDefEqual":
            return f"Level {param} with Attack equal to Defense"
        case "Item":
            return f"Use {item()}"
        case "HasMove":
            return f"Level up knowing {moves.get(str(param), str(param))}"
        case "DayHoldItem":
            return f"Level up in the day holding {item()}"
        case "NightHoldItem":
            return f"Level up at night holding {item()}"
        case "Happiness":
            return "Level up with high friendship"
        case "HappinessDay":
            return "Level up with high friendship in the day"
        case "HappinessNight":
            return "Level up with high friendship at night"
    raise SystemExit(f"Unknown evolution method {method!r}: add it to describe().")


def game_data(game):
    species = load_dat(game, "species.dat")
    items = names(load_dat(game, "items.dat"))
    moves = names(load_dat(game, "moves.dat"))
    base = {}  # symbol -> ivars, normal forms only
    for k, sp in species.items():
        if isinstance(k, str) and not sp.ivars.get("@form", 0):
            base[k] = sp.ivars
    out = {}
    for iv in base.values():
        evolutions = {}
        for target, method, param, is_prevo in iv["@evolutions"] or []:
            if is_prevo or str(target) not in base:
                continue  # the game also lists what it evolves *from*
            to = base[str(target)]["@id_number"]
            how = describe(str(method), param, items, moves)
            if how not in evolutions.setdefault(to, []):
                evolutions[to].append(how)
        out[iv["@id_number"]] = {
            "stats": [iv["@base_stats"][s] for s in STATS],
            "evolutions": evolutions,
        }
    return out


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    data = game_data(sys.argv[1])
    dex = json.load(open(DEX, encoding="utf-8"))
    by_id = {e["id"]: e for e in dex}
    missing = []
    for e in dex:
        e.pop("stats", None)
        e.pop("evolutions", None)
        d = data.get(e["id"])
        if not d:
            missing.append(e["name"])
            continue
        e["stats"] = d["stats"]
        evos = [{"to": by_id[to]["name"], "how": how} for to, how in d["evolutions"].items() if to in by_id]
        if evos:
            e["evolutions"] = evos
    # Same layout as build_if_dex.py writes: one Pokémon per line.
    with open(DEX, "w", encoding="utf-8", newline="\n") as f:
        f.write("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False) for e in dex) + "\n]\n")
    print(f"Stats and evolutions for {len(dex) - len(missing)} of {len(dex)} entries.")
    if missing:
        print("Not in the installed game:", ", ".join(missing))


if __name__ == "__main__":
    main()
