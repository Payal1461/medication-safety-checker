# Medication Safety Checker for Families of Older Adults

A software-only screening aid. A family member enters an older person's medicines; the tool maps brands to
active ingredients, applies published geriatric prescribing criteria, and returns plain-language
questions to ask the doctor.

**It is a screening aid only. It does not diagnose, prescribe, or tell anyone to stop a medicine.
No personal health data is stored.**

Built for the SciX India Hackathon (Pharma, software).

## How it works

1. `POST /normalize` - match typed names to active ingredients (typos are fuzzy-matched; user confirms).
2. `POST /questions` - ask only the follow-up questions the entered medicines make relevant.
3. `POST /check` - run the rules and return flags, a "not assessed" list and a disclaimer.

No machine learning in the checker, on purpose: every flag traces to a written rule and a source.

## Run the backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs to try the API. Run tests with `python -m pytest`.

## Example

```bash
curl -X POST http://127.0.0.1:8000/check -H "Content-Type: application/json" -d '{
  "age": 72,
  "medicines": ["Dolo 650", "Combiflam", "Ecosprin 75"],
  "answers": {"previous_heart_event": false, "taking_regularly": true}
}'
```

## Project status

- [x] Rule engine, API, tests (starter)
- [ ] Verify every drug entry and rule against its source (see DATA_SOURCES.md)
- [ ] Grow the drug table (target ~100-200) and rule set (~30-40)
- [ ] Synthetic test prescriptions + pharmacist labels, then precision/recall script
- [ ] React frontend
- [ ] Optional OCR for printed prescriptions

## Data

All drug and rule data in `backend/app/data` is **sample data to be verified**. See DATA_SOURCES.md.
