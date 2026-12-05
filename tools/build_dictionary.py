"""Build the expanded list from the pinned SCOWL 2020.12.07 archive."""
import argparse
import hashlib
import re
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# A limited explicit screen, not a guarantee of suitability.
BLOCK = set("fuck fucking fucked fucker shit shitty bullshit cunt bitch asshole bastard dickhead motherfucker nigger nigga faggot retard whore slut".split())

def build(archive, base):
    if hashlib.sha256(archive.read_bytes()).hexdigest() != "5587667caa20c4891390c2d42dbb4d5c4c3f41bee77af1457ece3ba23fb859cc":
        raise ValueError("Unexpected SCOWL archive checksum")
    words = set(base.splitlines())
    with tarfile.open(archive, "r:gz") as tar:
        blocked = set(BLOCK)
        for member in tar.getmembers():
            if "/misc/offensive." in member.name or "/misc/profane." in member.name:
                blocked.update(tar.extractfile(member).read().decode("latin1").lower().split())
        for level in (10, 20, 35):
            for region in ("english", "american"):
                name = f"scowl-2020.12.07/final/{region}-words.{level}"
                data = tar.extractfile(name).read().decode("latin1")
                for word in data.splitlines():
                    if re.fullmatch(r"[a-z]{4,12}", word) and word not in blocked:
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
