"""Builds app/data/rules.json (and criteria.csv for the pharmacist/working sheet) from the topics + spec,
then validates every token, condition and question. Run from backend/:  python3 -m tools.build_rules"""
import csv, json, sys
from pathlib import Path
from tools.criteria_topics import STOPP, START
from tools.spec import SPEC
from tools.make_data import ASK, CONDITIONS, CLASSES
from tools.why import WHY, source_detail

OUT = Path(__file__).resolve().parent.parent / "app" / "data"
VERIFIED_FILE = Path(__file__).resolve().parent / "verified.json"

def verified_ids():
    return set(json.loads(VERIFIED_FILE.read_text())["verified_ids"]) if VERIFIED_FILE.exists() else set()

TEMPLATES = {
 "age_risk": ("{t}: doctors often review this in older adults.", "Is this still the right medicine for me, given my age and health?"),
 "interaction": ("{t}: these medicines may not be a good mix in older adults.", "Is it safe for me to take these medicines together?"),
 "missing": ("{t}: a medicine usually considered in this situation was not found on the list.", "Should I be taking a medicine for this, or is there a reason I am not?"),
 "duplicate": ("{t}: two medicines of the same type are both on the list.", "Do I need both of these medicines?"),
}

def ingredient_universe():
    ings = set()
    with open(OUT / "drugs.csv", newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            ings |= set(row["ingredients"].split(";"))
    return ings

def build():
    rules = [{
        "id": "DUP-001", "category": "duplicate", "group": "A", "status": "drafted",
        "source": "Own logic: same active ingredient in more than one medicine",
        "topic": "Same active ingredient in more than one medicine",
        "message": "These medicines may share the same active ingredient.",
        "question": "Do I need both of these medicines?", "min_age": 0,
        "why": WHY["DUP-001"], "source_detail": source_detail("DUP-001", ""),
    }]
    not_assessable = []
    for fam, items in (("STOPP", STOPP), ("START", START)):
        for (code, topic, group, cat, meds, cond, ans, why, note) in items:
            rid = f"{fam}-{code}"
            base = {"id": rid, "group": group, "topic": topic, "source": f"{fam} v3 {code} (O'Mahony et al., Eur Geriatr Med 2023)", "min_age": 65}
            if group == "D":
                rules.append({**base, "category": "not_assessable", "status": "not_assessable", "reason": why}); continue
            spec = SPEC[rid]
            msg, q = TEMPLATES[cat]
            rule = {**base, "category": cat, "status": "drafted", "message": msg.format(t=topic), "question": q}
            rule.update(spec)
            rule["why"] = WHY[rid]
            rule["source_detail"] = source_detail(rid, topic)
            if rule.get("ans"):
                rule["ask"] = {k: ASK[k] for k in rule["ans"]}
            if note: rule["note"] = note
            rules.append(rule)
    ver = verified_ids()
    for r in rules:
        if r["id"] in ver and r["category"] != "not_assessable":
            r["status"] = "verified"
    missing_why = {r["id"] for r in rules if r["category"] != "not_assessable"} - set(WHY)
    assert not missing_why, f"rules without a why: {missing_why}"
    unused_why = set(WHY) - {r["id"] for r in rules}
    assert not unused_why, f"why entries without a rule: {unused_why}"
    extra = set(SPEC) - {f"{f}-{r[0]}" for f, it in (("STOPP", STOPP), ("START", START)) for r in it if r[2] != "D"}
    assert not extra, f"spec entries without an assessable criterion: {extra}"
    return rules

def validate(rules):
    errs, ings = [], ingredient_universe()
    def known(tok): return tok in CLASSES or tok in ings
    for r in rules:
        if r["category"] == "not_assessable": continue
        for key in ("a","b","req","absent","missing_all","classes"):
            for tok in r.get(key, []):
                if not known(tok): errs.append(f"{r['id']}: unknown token '{tok}' in {key}")
        for key in ("cond","cond_all","cond_none"):
            for c in r.get(key, []):
                if c not in CONDITIONS: errs.append(f"{r['id']}: unknown condition '{c}'")
        for k in r.get("ans", {}):
            if k not in ASK: errs.append(f"{r['id']}: unknown answer key '{k}'")
        has_trigger = r.get("a") or r.get("classes") or r.get("missing_all")
        if r["id"] != "DUP-001" and not has_trigger: errs.append(f"{r['id']}: no trigger")
        if r["category"] == "interaction" and not (r.get("b") or r.get("count_min")): errs.append(f"{r['id']}: interaction needs b or count_min")
    ids = [r["id"] for r in rules]
    if len(ids) != len(set(ids)): errs.append("duplicate rule ids")
    return errs

def main():
    rules = build()
    errs = validate(rules)
    for e in errs: print("ERROR", e)
    if errs: return 1
    (OUT / "rules.json").write_text(json.dumps(rules, indent=1, ensure_ascii=False))
    with open(OUT / "criteria.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(["id","group","category","status","topic","message","question","source"])
        for r in rules:
            w.writerow([r["id"], r["group"], r["category"], r["status"], r["topic"], r.get("message",""), r.get("question",""), r["source"]])
    from collections import Counter
    print(len(rules), "rules written;", dict(Counter(r["category"] for r in rules)))
    print("by group:", dict(Counter(r["group"] for r in rules)))
    return 0

if __name__ == "__main__":
    sys.exit(main())
