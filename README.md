# Medication Safety Checker for Families of Older Adults

A software-only **screening aid**. A family member enters an older person's medicines (and, optionally, known
conditions). The tool maps brands to active ingredients, applies published **STOPP/START version 3** criteria, and
returns plain-language questions to ask the doctor.

**It never tells anyone to stop a medicine, does not diagnose, and stores no personal health data.**
Built for the SciX India Hackathon (Pharma, software only).

> **Status: prototype.** Every rule is a *draft* until a pharmacist has reviewed it. Reports say so.

## What it covers
- 190 STOPP/START v3 criteria are logged. **123 are implemented as rules** (+1 own duplicate-ingredient rule).
  **67 are marked "not assessable"** because they need lab values, measurements, treatment history or clinical
  judgement that a medicine list cannot provide (`GET /coverage` lists each with its reason).
- No machine learning in the checker, on purpose: every flag traces to a written rule and a criterion code.

## Run it
```bash
# backend
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload            # http://127.0.0.1:8000/docs

# frontend (new terminal)
cd frontend
npm install
npm run dev                              # http://localhost:5173
```
Tests: `cd backend && python3 -m pytest` (59 tests).

## API
| Endpoint | Purpose |
|---|---|
| `GET /conditions` | tick-list of conditions the rules use |
| `POST /normalize` | what each typed medicine matched to (typos are fuzzy-matched; the user confirms) |
| `POST /questions` | follow-up yes/no questions needed **for these medicines only** |
| `POST /check` | run the rules; returns flags, not-assessed checks, unrecognised names, notices |
| `GET /coverage` | implemented / verified / not-assessable counts |

## How rules are made (traceable)
`tools/criteria_topics.py` (the 190 criteria, sorted into groups A-D) + `tools/spec.py` (machine encoding) +
`tools/make_data.py` (drug classes, brands, conditions) -> `python3 -m tools.build_rules` -> `app/data/rules.json`.
The generator validates every drug class, condition and question. Tests fail if `rules.json` is out of date.

## Verification workflow
1. Give `backend/evaluation/pharmacist_pack.xlsx` to a pharmacist (rule review, class and brand checks, 100 synthetic prescriptions to label).
2. `python3 -m tools.apply_pharmacist_review returned_pack.xlsx "Name, role" YYYY-MM-DD` marks agreed rules **verified**; others go to `tools/review_issues.md`.
3. Fix issues, rebuild, re-test. Run the app with `ONLY_VERIFIED=1` to use verified rules only.
4. `python3 -m evaluation.evaluate returned_pack.xlsx` computes precision and recall against the pharmacist's labels.

## Limits (read these)
- STOPP/START are European criteria, not Indian guidelines. Rules the tool cannot assess are listed, not hidden.
- Brand compositions and drug-class lists are drafts; confirm on the strip or with a pharmacist.
- Group-C rules only run for conditions the user ticks; families may not know all diagnoses.
- Developer tests (`tests/`) show the engine implements the rules as written; they are **not** clinical validation.
- Not yet included: AGS Beers criteria (phase 2), OCR for photos, other languages.

See DATA_SOURCES.md for sources and licences.
