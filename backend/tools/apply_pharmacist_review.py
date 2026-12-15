"""Reads the returned pharmacist pack and marks rules verified.
Rules marked Y in 'Rule review' become verified; N / Fix rules are listed in review_issues.md for correction.
Usage (from backend/):  python3 -m tools.apply_pharmacist_review path/to/returned_pack.xlsx "Reviewer name, role" 2027-01-02
Then:  python3 -m tools.build_rules && python3 -m pytest"""
import json
import sys
from pathlib import Path

from openpyxl import load_workbook

HERE = Path(__file__).resolve().parent


def main(path, reviewer, date):
    ws = load_workbook(path, data_only=True)["Rule review"]
    header = [c.value for c in ws[1]]
    ok, issues = [], []
    for row in ws.iter_rows(min_row=2, values_only=True):
        d = dict(zip(header, row))
        verdict = str(d.get("Agree? (Y / N / Fix)") or "").strip().upper()
        if verdict == "Y":
            ok.append(d["Rule ID"])
        elif verdict in ("N", "FIX"):
            issues.append(f"- **{d['Rule ID']}** ({verdict}): {d.get('Comment / correction') or '(no comment)'}")
    (HERE / "verified.json").write_text(json.dumps({"verified_ids": sorted(ok), "reviewer": reviewer, "date": date}, indent=1))
    (HERE / "review_issues.md").write_text("# Rules to fix after pharmacist review\n\n" + ("\n".join(issues) or "None."))
    print(f"{len(ok)} rules verified, {len(issues)} need changes (see tools/review_issues.md)")


if __name__ == "__main__":
    main(*sys.argv[1:4])
