"""Builds app/data/india_brands.csv.gz from junioralive/Indian-Medicine-Dataset (MIT).
Usage: python tools/build_india_brands.py indian_medicine_data.csv
The source lists at most two ingredients per product, and is not pharmacist-checked."""
import csv, gzip, io, re, sys
sys.path.insert(0, ".")
from app import engine

KNOWN = {i for v in engine.DRUGS.values() for i in v} | {i for v in engine.CLASSES.values() for i in v}
ALIAS = {"amoxycillin": "amoxicillin", "acetylsalicylic acid": "aspirin", "frusemide": "furosemide",
         "torasemide": "torsemide", "glyceryl trinitrate": "nitroglycerin"}
FORMS = r" (tablet|capsule|syrup|injection|suspension|cream|gel|drop|drops|ointment|solution)( (sr|xr|er|pr|mr|cr|od|dt))?$"

def squash(s):
    return " ".join(re.sub(r"[^a-z0-9]+", " ", s.lower()).split())

def ingredient(raw):
    name = " ".join(re.sub(r"\(.*?\)", "", raw).lower().split())
    words = name.split()
    # "metoprolol succinate" -> "metoprolol", only if the shorter name is one the rules know
    for n in range(len(words), 0, -1):
        short = " ".join(words[:n])
        short = ALIAS.get(short, short)
        if short in KNOWN:
            return short
    return ALIAS.get(name, name)

keys = {}
for row in csv.DictReader(open(sys.argv[1], encoding="utf-8")):
    ings = tuple(sorted({ingredient(row[c]) for c in ("short_composition1", "short_composition2") if row[c].strip()}))
    if not ings:
        continue
    full = squash(row["name"])
    for key in {full, re.sub(FORMS, "", full)}:
        if " " in key or len(key) >= 5:
            keys.setdefault(key, set()).add(ings)

# A name that maps to two different compositions is left out, never guessed
rows = sorted((k, "+".join(next(iter(v)))) for k, v in keys.items() if len(v) == 1)
with gzip.GzipFile("app/data/india_brands.csv.gz", "wb", mtime=0) as z:
    w = csv.writer(io.TextIOWrapper(z, encoding="utf-8", newline=""))
    w.writerows(rows)
known = sum(all(i in KNOWN for i in v.split("+")) for _, v in rows)
print(f"{len(rows)} names, {len(keys) - len(rows)} ambiguous left out, {known} with every ingredient known to the rules")
