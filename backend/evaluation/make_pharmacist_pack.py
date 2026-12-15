"""Builds pharmacist_pack.xlsx: rule review, class/brand checks and prescriptions to label.
Run from backend/ (needs openpyxl):  python3 -m evaluation.make_pharmacist_pack"""
import csv
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

from app import engine
from tools.make_data import ASK

HERE = Path(__file__).parent
OUT = HERE / "pharmacist_pack.xlsx"
nice = lambda toks: ", ".join(t.replace("_", " ") for t in toks)
cond_label = lambda keys: ", ".join(engine.CONDITIONS[k] for k in keys)


def describe(r):
    """Plain-English description of what the tool checks for one rule."""
    c = r["category"]
    if r["id"] == "DUP-001":
        return "Flags when the same active ingredient appears in two or more medicines on the list."
    if r.get("classes") and c == "duplicate":
        s = f"Flags when two or more DIFFERENT medicines of the same type are on the list, for any of: {nice(r['classes'])}"
    elif c == "interaction" and r.get("count_min"):
        s = f"Flags when {r['count_min']} or more different medicines from this group are on the list: {nice(r['a'])}"
    elif c == "interaction":
        s = f"Flags when a medicine from [{nice(r['a'])}] AND a medicine from [{nice(r['b'])}] are both on the list"
    elif c == "missing" and r.get("missing_all"):
        s = f"Flags when [{nice(r['req'])}] is on the list but any of these is missing: {nice(r['missing_all'])}"
    elif c == "missing":
        s = f"Flags when NONE of [{nice(r['a'])}] is on the list" + (f" while [{nice(r['req'])}] is on the list" if r.get("req") else "")
    else:
        s = f"Flags when a medicine from [{nice(r['a'])}] is on the list"
    if r.get("absent"): s += f"; and none of [{nice(r['absent'])}] is on the list"
    if r.get("cond"): s += f"; and any of these conditions is ticked: {cond_label(r['cond'])}"
    if r.get("cond_all"): s += f"; and all of these conditions are ticked: {cond_label(r['cond_all'])}"
    if r.get("cond_none"): s += f"; and none of these is ticked: {cond_label(r['cond_none'])}"
    for k, v in r.get("ans", {}).items():
        s += f"; and the answer is {'YES' if v else 'NO'} to: {ASK[k]}"
    return s + (f"  (age {r['min_age']}+)" if r.get("min_age") else "")


def parse_list(s): return [x for x in (s or "").split(";") if x]


def sheet(wb, title, header, widths, rows, wrap=True):
    ws = wb.create_sheet(title)
    ws.append(header)
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="12263A"); c.alignment = Alignment(wrap_text=True, vertical="center")
    for r in rows: ws.append(r)
    for i, w in enumerate(widths): ws.column_dimensions[chr(65 + i)].width = w
    if wrap:
        for row in ws.iter_rows(min_row=2):
            for c in row: c.alignment = Alignment(wrap_text=True, vertical="top")
    ws.freeze_panes = "B2"
    return ws


def main():
    wb = Workbook(); wb.remove(wb.active)
    readme = wb.create_sheet("Read me")
    for line in [
        "Medication Safety Checker - pharmacist review pack (prototype for the SciX India Hackathon)",
        "",
        "What this is: a screening tool that checks an older person's medicine list against published STOPP/START version 3 criteria. It never tells anyone to stop a medicine. All data here is a DRAFT written by the developer and needs your professional check.",
        "",
        "Please do these in order (about 2-3 hours in total):",
        "1) Sheet 'Rule review': for each rule, read 'What the tool checks' and the plain message. Pick Y (correct), N (wrong) or Fix (needs a change) in 'Agree?' and write the correction in 'Comment'.",
        "2) Sheet 'Classes': check each medicine group lists the right drugs (add or remove names in the 'Correction' column).",
        "3) Sheet 'Brands': check each brand's active ingredients (Y / correct it).",
        "4) Sheet 'Prescriptions': these are MADE-UP prescriptions (no real patients). For each one, list the Rule IDs (from the 'Rule review' sheet) that you would expect a careful review to flag, separated by ';'. If nothing should be flagged, type Y in 'Nothing to flag (Y)'. Do this on your own judgement first; please do not look at the tool's output.",
        "5) Optional: in 'Prescriptions', write any concern the criteria do not cover in 'Other concerns'.",
        "6) Add your name, role and the date below, and send the file back.",
        "",
        "Reviewer name / role / date:",
        "",
        "Source of the criteria: O'Mahony D, et al. STOPP/START criteria version 3. Eur Geriatr Med 2023;14(4):625-632 (Appendix 1).",
    ]: readme.append([line])
    readme.column_dimensions["A"].width = 140
    for row in readme.iter_rows():
        for c in row: c.alignment = Alignment(wrap_text=True, vertical="top")
    readme["A1"].font = Font(bold=True, size=13)

    rules = [r for r in engine.RULES if r["category"] != "not_assessable"]
    rr = sheet(wb, "Rule review", ["Rule ID", "Source", "Topic", "What the tool checks", "Message the family sees", "Question for the doctor", "Agree? (Y / N / Fix)", "Comment / correction"],
               [14, 22, 40, 70, 50, 40, 14, 40],
               [[r["id"], r["source"].split(" (")[0], r["topic"], describe(r), r["message"], r["question"], "", ""] for r in rules])
    dv = DataValidation(type="list", formula1='"Y,N,Fix"', allow_blank=True); rr.add_data_validation(dv); dv.add(f"G2:G{len(rules)+1}")

    sheet(wb, "Not assessable", ["Rule ID", "Topic", "Why the tool cannot check it"], [14, 55, 70],
          [[r["id"], r["topic"], r["reason"]] for r in engine.RULES if r["category"] == "not_assessable"])
    sheet(wb, "Classes", ["Group name", "Contains (drugs or other groups)", "Correction"], [38, 100, 50],
          [[k, nice(v), ""] for k, v in engine.CLASSES.items()])
    brands = [r for r in csv.DictReader(open(engine.DATA / "drugs.csv", encoding="utf-8")) if r["type"] == "brand"]
    br = sheet(wb, "Brands", ["Brand", "Active ingredients (our table)", "Correct? (Y / correction)"], [26, 60, 40],
               [[b["name"], nice(b["ingredients"].split(";")), ""] for b in brands])

    pres = list(csv.DictReader(open(HERE / "synthetic_prescriptions.csv", encoding="utf-8")))
    rows = []
    for p in pres:
        conds = parse_list(p["conditions"])
        answers = []
        for part in parse_list(p["answers"]):
            k, _, v = part.partition("="); answers.append(f"{ASK[k]} {v.upper()}")
        rows.append([p["id"], int(p["age"]), p["medicines"].replace(";", ", "), cond_label(conds) or "(none ticked)", " | ".join(answers) or "(no questions needed)", "", "", "",
                     p["medicines"], p["conditions"], p["answers"]])
    ws = sheet(wb, "Prescriptions", ["id", "age", "medicines", "Conditions (plain)", "Answers given (plain)", "Rule IDs you expect", "Nothing to flag (Y)", "Other concerns",
                                     "medicines_key", "conditions_key", "answers_key"],
               [8, 6, 46, 40, 60, 30, 14, 40, 20, 20, 20], rows)
    # machine-readable columns used by evaluate.py (kept at the right)
    hdr = [c.value for c in ws[1]]
    hdr[hdr.index("medicines_key")] = "medicines"; hdr[hdr.index("conditions_key")] = "conditions"; hdr[hdr.index("answers_key")] = "answers"
    # rename duplicates: plain medicines column is 'medicines (plain)'
    hdr[hdr.index("medicines")] = "medicines (plain)" if hdr.count("medicines") > 1 and hdr.index("medicines") == 2 else hdr[hdr.index("medicines")]
    for i, h in enumerate(hdr, start=1): ws.cell(1, i, h)
    wb.save(OUT)
    print(f"saved {OUT}: {len(rules)} rules to review, {len(brands)} brands, {len(pres)} prescriptions")


if __name__ == "__main__":
    main()
