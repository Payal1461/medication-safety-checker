from app import engine
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def types(report):
    return [f["rule_id"] for f in report["flags"]]


def test_exact_and_fuzzy_match():
    assert engine.normalize_one("Combiflam")["ingredients"] == ["ibuprofen", "paracetamol"]
    fuzzy = engine.normalize_one("Ecosprn 75")
    assert fuzzy["match_type"] == "fuzzy" and fuzzy["ingredients"] == ["aspirin"]
    assert engine.normalize_one("zzzxxyy")["match_type"] == "unknown"


def test_duplicate_paracetamol():
    n = engine.normalize(["Dolo 650", "Combiflam"])
    assert "DUP-001" in types(engine.run_checks(n, 72, {}))


def test_aspirin_fires_only_without_heart_event():
    n = engine.normalize(["Ecosprin 75"])
    assert "BEERS-ASP-PRIMARY" in types(engine.run_checks(n, 72, {"previous_heart_event": False}))
    assert "BEERS-ASP-PRIMARY" not in types(engine.run_checks(n, 72, {"previous_heart_event": True}))


def test_missing_answer_is_not_assessed_not_guessed():
    n = engine.normalize(["Ecosprin 75"])
    report = engine.run_checks(n, 72, {})
    assert "BEERS-ASP-PRIMARY" not in types(report)
    assert report["not_assessed"][0]["rule_id"] == "BEERS-ASP-PRIMARY"


def test_age_below_threshold_skips_age_rules():
    n = engine.normalize(["glimepiride"])
    assert engine.run_checks(n, 50, {})["flags"] == []
    assert "BEERS-SULFONYLUREA" in types(engine.run_checks(n, 70, {}))


def test_questions_depend_on_medicines():
    q = engine.required_questions(engine.normalize(["Dolo 650"]), 72)
    assert q == []
    keys = [x["key"] for x in engine.required_questions(engine.normalize(["Ecosprin 75", "Brufen"]), 72)]
    assert set(keys) == {"previous_heart_event", "taking_regularly"}


def test_api_flow():
    body = {"age": 72, "medicines": ["Dolo 650", "Combiflam", "Ecosprin 75"],
            "answers": {"previous_heart_event": False, "taking_regularly": True}}
    r = client.post("/check", json=body)
    assert r.status_code == 200
    ids = [f["rule_id"] for f in r.json()["flags"]]
    assert {"DUP-001", "BEERS-ASP-PRIMARY", "BEERS-NSAID-CHRONIC"} <= set(ids)
    assert "disclaimer" in r.json()
    assert client.post("/check", json={"age": 72, "medicines": []}).status_code == 422
