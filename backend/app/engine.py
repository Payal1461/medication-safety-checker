"""Rule engine: typed names -> ingredients -> rules -> flags.
No machine learning on purpose: every flag traces to a written rule and its source criterion.

Rule categories (rules.json): duplicate | age_risk | interaction | missing | not_assessable.
not_assessable rules never fire; they are kept so coverage is reported honestly."""
import csv
import gzip
import json
import os
import re
from pathlib import Path

from rapidfuzz import fuzz, process

DATA = Path(__file__).parent / "data"
FUZZY_CUTOFF = 90

DISCLAIMER = (
    "This is a screening aid. It does not diagnose or prescribe. "
    "Do not stop or change any medicine without talking to your doctor."
)
PROTOTYPE_NOTICE = (
    "Prototype: the rules behind these flags have not yet been reviewed by a pharmacist or doctor."
)


def _load_json(name):
    with open(DATA / name, encoding="utf-8") as f:
        return json.load(f)


def _load_drugs() -> dict[str, list[str]]:
    drugs = {}
    with open(DATA / "drugs.csv", newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            drugs[row["name"].strip().lower()] = [i.strip().lower() for i in row["ingredients"].split(";")]
    return drugs


DRUGS = _load_drugs()


def _load_india() -> dict[str, str]:
    """Public Indian brand list. Exact match only, and the user confirms each one."""
    path = DATA / "india_brands.csv.gz"
    if not path.exists():
        return {}
    with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
        return dict(csv.reader(f))


INDIA = _load_india()


FILLER = {"tablet", "tablets", "tab", "capsule", "capsules", "cap", "syrup", "the", "and", "for", "not"}


def _looks_like_brand(name: str) -> bool:
    """Stray letters in OCR text ("o o", "p 40") must not count as a medicine."""
    return any(sum(c.isalpha() for c in w) >= 3 and w not in FILLER for w in name.split())


def _squash(s: str) -> str:
    return " ".join(re.sub(r"[^a-z0-9]+", " ", s.lower()).split())
CLASSES = {k: v for k, v in _load_json("classes.json").items() if not k.startswith("_")}
CONDITIONS = _load_json("conditions.json")
RULES = _load_json("rules.json")
if os.environ.get("ONLY_VERIFIED") == "1":
    RULES = [r for r in RULES if r["status"] in ("verified", "not_assessable")]


def expand(token: str, _seen=None) -> frozenset:
    """Class name -> set of ingredients (classes may contain other classes)."""
    _seen = _seen or set()
    if token in _seen:
        return frozenset()
    if token in CLASSES:
        out = set()
        for m in CLASSES[token]:
            out |= expand(m, _seen | {token})
        return frozenset(out)
    return frozenset({token})


# ---------- step 1: names -> ingredients ----------

_NOISE = re.compile(r"\b(tab|tabs|tablet|tablets|cap|caps|capsule|capsules|syp|syrup|inj|injection)\b\.?")


def _clean(raw: str) -> str:
    s = raw.lower().strip().replace("_", " ")
    s = re.sub(r"(\d)\s*(mg|mcg|gm|g)\b", r"\1", s)
    s = _NOISE.sub(" ", s)
    s = re.sub(r"[^a-z0-9+ ]", " ", s)
    return " ".join(s.split())


def normalize_one(raw: str) -> dict:
    # "name (2)" is a second medicine with the same name, so it keeps its own label
    second = re.fullmatch(r"(.*\S)\s*\((\d)\)", raw.strip())
    if second:
        item = normalize_one(second.group(1))
        name = item["matched_name"] or second.group(1)
        return {**item, "input": raw, "matched_name": f"{name} ({second.group(2)})"}
    # "brand = a + b": an unlisted brand with the ingredients the user read from the pack
    if "=" in raw:
        brand, _, listed = raw.partition("=")
        parts = [normalize_one(p) for p in listed.split("+") if p.strip()]
        ings = list(dict.fromkeys(i for p in parts for i in p["ingredients"]))
        if ings:
            missed = [p["input"].strip() for p in parts if not p["ingredients"]]
            label = brand.strip().lower() + (f" (not checked: {', '.join(missed)})" if missed else "")
            sure = all(p["match_type"] == "exact" for p in parts)
            return {"input": raw, "matched_name": label, "ingredients": ings, "match_type": "exact" if sure else "fuzzy"}
        return {"input": raw, "matched_name": None, "ingredients": [], "match_type": "unknown"}
    # "a + b" is one medicine containing both
    if "+" in raw:
        parts = [normalize_one(p) for p in raw.split("+") if p.strip()]
        if parts and all(p["ingredients"] for p in parts):
            return {"input": raw, "matched_name": " + ".join(p["matched_name"] for p in parts),
                    "ingredients": list(dict.fromkeys(i for p in parts for i in p["ingredients"])),
                    "match_type": "exact" if all(p["match_type"] == "exact" for p in parts) else "fuzzy"}
    key = _clean(raw)
    if key in DRUGS:
        return {"input": raw, "matched_name": key, "ingredients": DRUGS[key], "match_type": "exact"}
    brand = _squash(raw)
    if brand in INDIA:
        # "fuzzy" makes the app ask the user to confirm
        return {"input": raw, "matched_name": brand, "ingredients": INDIA[brand].split("+"), "match_type": "fuzzy"}
    best = process.extractOne(key, list(DRUGS), scorer=fuzz.WRatio, score_cutoff=FUZZY_CUTOFF)
    if best:
        return {"input": raw, "matched_name": best[0], "ingredients": DRUGS[best[0]], "match_type": "fuzzy"}
    return {"input": raw, "matched_name": None, "ingredients": [], "match_type": "unknown"}


def find_in_text(text: str) -> list[str]:
    """Known medicine names that appear exactly in OCR text. No fuzzy guessing."""
    def squash(s):
        return " ".join(re.sub(r"[^a-z0-9]+", " ", s.lower()).split())

    hay = f" {squash(text)} "
    found = []
    # Indian brands: two words or more, so ordinary words are not read as medicines
    for line in [hay]:
        words = line.split()
        i = 0
        while i < len(words):
            for n in range(min(6, len(words) - i), 1, -1):
                name = " ".join(words[i:i + n])
                if name in INDIA and name not in DRUGS and _looks_like_brand(name):
                    found.append(name)
                    hay = hay.replace(f" {name} ", " | ")
                    i += n
                    break
            else:
                i += 1
    for name in sorted(DRUGS, key=len, reverse=True):
        needle = f" {squash(name)} "
        if needle in hay:
            found.append(name)
            hay = hay.replace(needle, " | ")
    return found


def normalize(medicines: list[str]) -> list[dict]:
    return [normalize_one(m) for m in medicines]


class Ctx:
    def __init__(self, normalized, age, conditions, answers):
        self.age = age
        self.conditions = {c.strip().lower() for c in (conditions or [])}
        self.answers = answers or {}
        self.index: dict[str, list[str]] = {}      # ingredient -> medicine labels
        for item in normalized:
            label = item["matched_name"] or item["input"]
            for ing in item["ingredients"]:
                self.index.setdefault(ing, []).append(label)

    def present(self, tokens) -> list[str]:
        wanted = set()
        for t in tokens or []:
            wanted |= expand(t)
        return [i for i in self.index if i in wanted]

    def meds(self, ingredients) -> list[str]:
        return sorted({m for i in ingredients for m in self.index[i]})


def _flag(rule, medicines, ingredients, message=None):
    return {
        "rule_id": rule["id"], "type": "duplicate" if rule["category"] == "duplicate" else rule["category"],
        "medicines": medicines, "ingredients": ingredients,
        "message": message or rule["message"], "question": rule["question"],
        "source": rule["source"], "source_detail": rule["source_detail"], "why": rule["why"], "review_status": rule["status"],
    }


def _trigger(rule, ctx):
    """Returns (medicines, ingredients, extra_message) if the medicine part of the rule is met, else None."""
    cat = rule["category"]
    if cat == "duplicate":
        if rule.get("classes"):
            hit_ings = []
            for tok in rule["classes"]:
                present = ctx.present([tok])
                if len(present) >= 2:
                    hit_ings += present
            return (ctx.meds(hit_ings), hit_ings, None) if hit_ings else None
        return None  # ingredient-level handled separately
    if cat == "interaction":
        if rule.get("count_min"):
            ings = ctx.present(rule["a"])
            meds = ctx.meds(ings)
            return (meds, ings, None) if len(meds) >= rule["count_min"] else None
        a, b = ctx.present(rule["a"]), ctx.present(rule["b"])
        if not a or not b:
            return None
        ma, mb = set(ctx.meds(a)), set(ctx.meds(b))
        if ma == mb and len(ma) == 1:
            return None  # one combination product alone is not a pair
        return sorted(ma | mb), a + b, None
    if cat == "age_risk":
        a = ctx.present(rule["a"])
        if not a or (rule.get("absent") and ctx.present(rule["absent"])):
            return None
        return ctx.meds(a), a, None
    if cat == "missing":
        if rule.get("req") and not ctx.present(rule["req"]):
            return None
        if rule.get("missing_all"):
            gone = [t for t in rule["missing_all"] if not ctx.present([t])]
            if not gone:
                return None
            req = ctx.present(rule.get("req"))
            return ctx.meds(req), req, "Not found on the list: " + ", ".join(t.replace("_", " ") for t in gone)
        if ctx.present(rule["a"]):
            return None
        req = ctx.present(rule.get("req"))
        return ctx.meds(req), req, None
    return None


def _evaluate(rule, ctx):
    """-> ('skip'|'needs_conditions'|'needs_answers'|'fire', payload)"""
    if rule["category"] == "not_assessable" or ctx.age < rule.get("min_age", 65):
        return "skip", None
    if rule["id"] == "DUP-001":
        hits = [(i, m) for i, m in ctx.index.items() if len(m) > 1]
        if not hits:
            return "skip", None
        return "fire", [_flag(rule, sorted(set(m)), [i], f"{rule['message']} (shared ingredient: {i.replace('_', ' ')})") for i, m in hits]
    trig = _trigger(rule, ctx)
    if trig is None:
        return "skip", None
    meds, ings, extra = trig
    # conditions the user ticked
    any_c, all_c, none_c = rule.get("cond"), rule.get("cond_all"), rule.get("cond_none")
    if (any_c or all_c) and not ctx.conditions:
        return "needs_conditions", None
    if any_c and not (set(any_c) & ctx.conditions):
        return "skip", None
    if all_c and not set(all_c) <= ctx.conditions:
        return "skip", None
    if none_c and set(none_c) & ctx.conditions:
        return "skip", None
    # yes/no answers
    missing_keys = []
    for key, expected in rule.get("ans", {}).items():
        if key not in ctx.answers:
            missing_keys.append(key)
        elif ctx.answers[key] != expected:
            return "skip", None
    if missing_keys:
        return "needs_answers", missing_keys
    msg = rule["message"] + (f" ({extra})" if extra else "")
    return "fire", [_flag(rule, meds, ings, msg)]


def required_questions(normalized, age, conditions=None, answers=None):
    ctx = Ctx(normalized, age, conditions, answers)
    seen, out = set(), []
    for rule in RULES:
        state, payload = _evaluate(rule, ctx)
        if state == "needs_answers":
            for key in payload:
                if key not in seen:
                    seen.add(key)
                    out.append({"key": key, "question": rule["ask"][key], "rule_id": rule["id"]})
    return out


def run_checks(normalized, age, answers=None, conditions=None) -> dict:
    ctx = Ctx(normalized, age, conditions, answers)
    flags, not_assessed, need_cond = [], [], []
    for rule in RULES:
        state, payload = _evaluate(rule, ctx)
        if state == "fire":
            flags += payload
        elif state == "needs_answers":
            not_assessed.append({"rule_id": rule["id"], "reason": "No answer to: " + "; ".join(rule["ask"][k] for k in payload)})
        elif state == "needs_conditions":
            need_cond.append(rule["id"])
    unverified = any(f["review_status"] != "verified" for f in flags)
    return {
        "flags": flags,
        "not_assessed": not_assessed,
        "unrecognised": [n["input"] for n in normalized if n["match_type"] == "unknown"],
        "conditions_provided": bool(ctx.conditions),
        "checks_needing_conditions": need_cond,
        "prototype_notice": PROTOTYPE_NOTICE if unverified else None,
        "disclaimer": DISCLAIMER,
    }


def conditions_list() -> list[dict]:
    return [{"key": k, "label": v} for k, v in CONDITIONS.items()]


def coverage() -> dict:
    from collections import Counter
    return {
        "total_rules": len(RULES),
        "assessable": sum(1 for r in RULES if r["category"] != "not_assessable"),
        "by_category": dict(Counter(r["category"] for r in RULES)),
        "by_group": dict(Counter(r["group"] for r in RULES)),
        "by_status": dict(Counter(r["status"] for r in RULES)),
        "not_assessable": [{"id": r["id"], "topic": r["topic"], "reason": r["reason"]} for r in RULES if r["category"] == "not_assessable"],
    }
