"""Rule engine: brand -> ingredients -> rules -> flags.
No machine learning on purpose: every flag must be explainable and traceable to a source."""
import csv
import json
from pathlib import Path

from rapidfuzz import fuzz, process

DATA = Path(__file__).parent / "data"
FUZZY_CUTOFF = 88

DISCLAIMER = (
    "This is a screening aid. It does not diagnose or prescribe. "
    "Do not stop or change any medicine without talking to your doctor."
)


def _load_drugs() -> dict[str, list[str]]:
    drugs: dict[str, list[str]] = {}
    with open(DATA / "drugs.csv", newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            drugs[row["name"].strip().lower()] = [
                i.strip().lower() for i in row["ingredients"].split(";")
            ]
    return drugs


def _load_json(name: str):
    with open(DATA / name, encoding="utf-8") as f:
        return json.load(f)


DRUGS = _load_drugs()
CLASSES = {k: v for k, v in _load_json("classes.json").items() if not k.startswith("_")}
RULES = _load_json("rules.json")


def normalize_one(raw: str) -> dict:
    """Match one typed medicine name to its active ingredients."""
    key = " ".join(raw.strip().lower().split())
    if key in DRUGS:
        return {"input": raw, "matched_name": key, "ingredients": DRUGS[key], "match_type": "exact"}
    best = process.extractOne(key, list(DRUGS), scorer=fuzz.WRatio, score_cutoff=FUZZY_CUTOFF)
    if best:
        name = best[0]
        return {"input": raw, "matched_name": name, "ingredients": DRUGS[name], "match_type": "fuzzy"}
    return {"input": raw, "matched_name": None, "ingredients": [], "match_type": "unknown"}


def normalize(medicines: list[str]) -> list[dict]:
    return [normalize_one(m) for m in medicines]


def _index(normalized: list[dict]) -> dict[str, list[str]]:
    """ingredient -> list of medicine names that contain it."""
    index: dict[str, list[str]] = {}
    for item in normalized:
        label = item["matched_name"] or item["input"]
        for ing in item["ingredients"]:
            index.setdefault(ing, []).append(label)
    return index


def _targets(rule: dict, index: dict[str, list[str]]) -> list[str]:
    wanted = set(rule.get("ingredients", []))
    for cls in rule.get("classes", []):
        wanted |= set(CLASSES.get(cls, []))
    return [ing for ing in index if ing in wanted]


def required_questions(normalized: list[dict], age: int) -> list[dict]:
    """Follow-up questions needed, based only on the medicines entered."""
    index = _index(normalized)
    seen: set[str] = set()
    out = []
    for rule in RULES:
        if rule["type"] == "duplicate" or not rule.get("needs"):
            continue
        if age >= rule.get("min_age", 0) and _targets(rule, index) and rule["needs"] not in seen:
            seen.add(rule["needs"])
            out.append({"key": rule["needs"], "question": rule["ask"], "rule_id": rule["id"]})
    return out


def run_checks(normalized: list[dict], age: int, answers: dict[str, bool]) -> dict:
    index = _index(normalized)
    flags, not_assessed = [], []

    for rule in RULES:
        if rule["type"] == "duplicate":
            for ing, meds in index.items():
                if len(meds) > 1:
                    flags.append({
                        "rule_id": rule["id"], "type": "duplicate",
                        "medicines": sorted(set(meds)), "ingredients": [ing],
                        "message": f"{rule['message']} (shared ingredient: {ing})",
                        "question": rule["question"], "source": rule["source"],
                    })
            continue

        targets = _targets(rule, index)
        if not targets or age < rule.get("min_age", 0):
            continue

        needs = rule.get("needs")
        if needs:
            if needs not in answers:
                not_assessed.append({"rule_id": rule["id"], "reason": f"No answer to: {rule['ask']}"})
                continue
            if answers[needs] != rule["fire_if"]:
                continue

        meds = sorted({m for ing in targets for m in index[ing]})
        flags.append({
            "rule_id": rule["id"], "type": rule["type"],
            "medicines": meds, "ingredients": targets,
            "message": rule["message"], "question": rule["question"], "source": rule["source"],
        })

    return {
        "flags": flags,
        "not_assessed": not_assessed,
        "unrecognised": [n["input"] for n in normalized if n["match_type"] == "unknown"],
        "disclaimer": DISCLAIMER,
    }
