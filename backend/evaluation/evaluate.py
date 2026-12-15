"""Scores the tool against a pharmacist's labels: precision, recall, F1 (at rule-ID level per prescription).
Usage (from backend/):  python3 -m evaluation.evaluate path/to/pharmacist_pack_filled.xlsx
Gold labels come from the sheet 'Prescriptions': columns 'Rule IDs you expect' and 'Nothing to flag (Y)'."""
import sys
from collections import defaultdict
from pathlib import Path

from app import engine


def parse_list(s):
    return [x.strip() for x in str(s or "").replace(",", ";").split(";") if x.strip()]


def parse_answers(s):
    out = {}
    for part in parse_list(s):
        k, _, v = part.partition("=")
        out[k] = v.strip().lower() == "yes"
    return out


def predict(row):
    meds = parse_list(row["medicines"])
    report = engine.run_checks(engine.normalize(meds), int(row["age"]), parse_answers(row["answers"]), parse_list(row["conditions"]))
    return {f["rule_id"] for f in report["flags"]}


def score(pred, gold, clean=None):
    """pred, gold: lists of sets of rule IDs (one per prescription). clean: list of bools (pharmacist says nothing to flag)."""
    cat = {r["id"]: r["category"] for r in engine.RULES}
    tp = fp = fn = 0
    by_cat = defaultdict(lambda: [0, 0, 0])
    fps, fns = [], []
    for i, (p, g) in enumerate(zip(pred, gold)):
        for r in p & g: tp += 1; by_cat[cat.get(r, "unknown")][0] += 1
        for r in p - g: fp += 1; by_cat[cat.get(r, "unknown")][1] += 1; fps.append((i, r))
        for r in g - p: fn += 1; by_cat[cat.get(r, "unknown")][2] += 1; fns.append((i, r))
    def prf(t, f_p, f_n):
        pr = t / (t + f_p) if t + f_p else None
        rc = t / (t + f_n) if t + f_n else None
        f1 = 2 * pr * rc / (pr + rc) if pr and rc else None
        return pr, rc, f1
    pr, rc, f1 = prf(tp, fp, fn)
    out = {"tp": tp, "fp": fp, "fn": fn, "precision": pr, "recall": rc, "f1": f1,
           "by_category": {c: dict(zip(("tp", "fp", "fn", "precision", "recall", "f1"), (*v, *prf(*v)))) for c, v in by_cat.items()},
           "false_positives": fps, "false_negatives": fns}
    if clean is not None:
        clean_idx = [i for i, c in enumerate(clean) if c]
        out["clean_prescriptions"] = len(clean_idx)
        out["clean_with_no_flag"] = sum(1 for i in clean_idx if not pred[i])
    return out


def load_xlsx(path):
    from openpyxl import load_workbook
    ws = load_workbook(path, data_only=True)["Prescriptions"]
    header = [c.value for c in ws[1]]
    rows = []
    for r in ws.iter_rows(min_row=2, values_only=True):
        d = dict(zip(header, r))
        if d.get("id"): rows.append(d)
    return rows


def fmt(x): return "n/a" if x is None else f"{x:.1%}"


def main(path):
    rows = load_xlsx(path)
    labelled = [r for r in rows if r.get("Rule IDs you expect") or str(r.get("Nothing to flag (Y)") or "").upper() == "Y"]
    print(f"{len(labelled)} of {len(rows)} prescriptions labelled")
    pred = [predict(r) for r in labelled]
    gold = [set(parse_list(r.get("Rule IDs you expect"))) for r in labelled]
    clean = [str(r.get("Nothing to flag (Y)") or "").upper() == "Y" for r in labelled]
    unknown = {g for s in gold for g in s} - {r["id"] for r in engine.RULES}
    out_of_scope = {g for s in gold for g in s} & {r["id"] for r in engine.RULES if r["category"] == "not_assessable"}
    res = score(pred, gold, clean)
    lines = [f"# Evaluation results", "", f"Prescriptions labelled: {len(labelled)}", f"Precision: {fmt(res['precision'])}   Recall: {fmt(res['recall'])}   F1: {fmt(res['f1'])}",
             f"TP {res['tp']}  FP {res['fp']}  FN {res['fn']}", ""]
    if "clean_prescriptions" in res:
        lines.append(f"Prescriptions the pharmacist marked clean: {res['clean_prescriptions']}; tool raised no flag on {res['clean_with_no_flag']} of them.")
    lines += ["", "| Category | TP | FP | FN | Precision | Recall |", "|---|---|---|---|---|---|"]
    for c, v in sorted(res["by_category"].items()):
        lines.append(f"| {c} | {v['tp']} | {v['fp']} | {v['fn']} | {fmt(v['precision'])} | {fmt(v['recall'])} |")
    if unknown: lines += ["", f"Labels naming unknown rule IDs (check typos): {sorted(unknown)}"]
    if out_of_scope: lines += ["", f"Labels naming rules the tool cannot assess (counted as misses): {sorted(out_of_scope)}"]
    lines += ["", "## Misses (pharmacist flagged, tool did not)"] + [f"- {labelled[i]['id']}: {r}" for i, r in res["false_negatives"]]
    lines += ["", "## False alarms (tool flagged, pharmacist did not)"] + [f"- {labelled[i]['id']}: {r}" for i, r in res["false_positives"]]
    text = "\n".join(lines)
    Path(path).with_suffix(".results.md").write_text(text)
    print(text)


if __name__ == "__main__":
    main(sys.argv[1])
