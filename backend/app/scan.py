"""Reads age and directions from OCR text of a printed prescription."""
import json
import re
from pathlib import Path

from app import engine

CLASSES = json.loads((Path(__file__).parent / "data" / "classes.json").read_text())
# question key -> (drug class, the duration must be longer than this many days)
LONG = {"nsaid_long_term": ("nsaid", 90), "benzo_4_weeks": ("benzodiazepine", 27),
        "opioid_long_term": ("opioid", 90), "steroid_over_3_months": ("systemic_corticosteroid", 90),
        "antipsychotic_long_term": ("antipsychotic", 90)}
UNIT = {"day": 1, "week": 7, "month": 30, "year": 365}


def find_age(text):
    for pat in (r"\bage(?:\s*/\s*(?:sex|gender))?\s*[:\-]?\s*(\d{1,3})\b",
                r"\b(\d{2,3})\s*(?:years?\s*old|yrs?\b)"):
        m = re.search(pat, text, re.I)
        if m and 1 <= int(m.group(1)) <= 120:
            return int(m.group(1))
    return None


def read(text):
    details, seen = [], set()
    for line in text.splitlines():
        names = engine.find_in_text(line)
        if not names:
            continue
        ings = {n: set(engine.normalize([n])[0]["ingredients"]) for n in names}
        # "Dolo 650 (paracetamol)" is one medicine, not two
        names = [n for n in names if not any(
            o != n and n in ings[n] and ings[n] <= ings[o] for o in names)]
        m = re.search(r"(\d+)\s*(day|week|month|year)s?\b(?!\s*old)", line, re.I)
        days = int(m.group(1)) * UNIT[m.group(2).lower()] if m else 0
        for n in names:
            if n in seen:
                continue
            seen.add(n)
            suggests = [k for k, (c, limit) in LONG.items()
                        if days > limit and ings[n] & set(CLASSES.get(c, []))]
            details.append({"name": n, "ingredients": sorted(ings[n]), "line": line.strip()[:120], "suggests": suggests})
    return {"found": [d["name"] for d in details], "age": find_age(text), "details": details}
