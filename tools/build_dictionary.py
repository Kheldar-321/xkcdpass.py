"""Build the expanded list from the pinned SCOWL 2020.12.07 archive."""
import argparse
import re
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# A limited explicit screen, not a guarantee of suitability.
BLOCK = set("fuck fucking fucked fucker shit shitty bullshit cunt bitch asshole bastard dickhead motherfucker nigger nigga faggot retard whore slut".split())

def build(archive, base):
    words = set(base.splitlines())
    with tarfile.open(archive, "r:gz") as tar:
        for level in (10, 20, 35):
            for region in ("english", "american"):
                name = f"scowl-2020.12.07/final/{region}-words.{level}"
                data = tar.extractfile(name).read().decode("latin1")
                for word in data.splitlines():
                    if re.fullmatch(r"[a-z]{4,12}", word) and word not in BLOCK:
                        if level < 35 or len(word) <= 7:
                            words.add(word)
        license_text = tar.extractfile("scowl-2020.12.07/Copyright").read()
    return sorted(words), license_text

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("archive", type=Path)
    args = parser.parse_args()
    base = (ROOT / "xkcdpass-curated.txt").read_text(encoding="utf-8")
    words, notice = build(args.archive, base)
    assert len(words) == len({w.casefold() for w in words})
    assert set(base.splitlines()) <= set(words)
    (ROOT / "xkcdpass-expanded.txt").write_text("\n".join(words) + "\n", encoding="utf-8")
    (ROOT / "SCOWL-Copyright.txt").write_bytes(notice)
    print("Total:", len(words))
    for lo, hi in ((4,6),(5,6),(5,9),(4,12)):
        eligible = {w.lower() for w in words if lo <= len(w) <= hi}
        prefixes = sum(any(w[:i] in eligible for i in range(lo, len(w))) for w in eligible)
        print(f"{lo}-{hi}: {len(eligible)} eligible; {prefixes} words have an eligible shorter prefix")

if __name__ == "__main__":
    main()
