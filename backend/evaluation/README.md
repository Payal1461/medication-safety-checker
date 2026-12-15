# Evaluation

1. `python3 -m evaluation.generate_prescriptions` makes 100 synthetic prescriptions (fixed seed, no real patients).
2. `python3 -m evaluation.make_pharmacist_pack` builds `pharmacist_pack.xlsx` (needs `pip install -r requirements-eval.txt`).
3. The pharmacist labels the sheet **without seeing the tool's output**.
4. `python3 -m evaluation.evaluate returned_pack.xlsx` prints precision, recall and F1 per rule category, plus every miss and false alarm.

Precision = correct flags / all flags raised. Recall = real problems caught / all real problems.
`dev_cases.json` holds 37 hand-written regression cases used by the test suite; they are developer checks, not clinical validation.
