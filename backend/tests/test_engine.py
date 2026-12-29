"""Engine tests. They check that the engine implements each rule as written (developer tests).
They are NOT clinical validation: that needs pharmacist-labelled prescriptions (see evaluation/)."""
from fastapi.testclient import TestClient

from app import engine
from app.main import app

client = TestClient(app)


def check(meds, age=72, answers=None, conditions=None):
    return engine.run_checks(engine.normalize(meds), age, answers or {}, conditions or [])


def ids(report):
    return [f["rule_id"] for f in report["flags"]]


# ---- names ----
def test_brand_generic_typo_and_noise():
    assert engine.normalize_one("Combiflam")["ingredients"] == ["ibuprofen", "paracetamol"]
    assert engine.normalize_one("Ecosprin 75 mg tab")["ingredients"] == ["aspirin"]
    fuzzy = engine.normalize_one("Ecosprn 75")
    assert fuzzy["match_type"] == "fuzzy" and fuzzy["ingredients"] == ["aspirin"]
    assert engine.normalize_one("zzzxxyy")["match_type"] == "unknown"


# ---- core rule types ----
def test_ingredient_duplicate():
    assert "DUP-001" in ids(check(["Dolo 650", "Combiflam"]))


def test_interaction_pair_and_single_combination_product():
    assert "STOPP-B3" in ids(check(["Metolar", "Calaptin"]))
    assert "STOPP-B3" not in ids(check(["Metolar"]))
    assert "STOPP-C10" in ids(check(["Brufen", "Warfarin"]))


def test_age_threshold():
    assert "STOPP-D24" in ids(check(["Avil"], age=70))
    assert ids(check(["Avil"], age=60)) == []


def test_answer_gates_the_flag_and_missing_answer_is_not_guessed():
    assert "STOPP-C16" in ids(check(["Ecosprin 75"], answers={"has_vascular_disease": False}))
    assert "STOPP-C16" not in ids(check(["Ecosprin 75"], answers={"has_vascular_disease": True}))
    r = check(["Ecosprin 75"])
    assert "STOPP-C16" not in ids(r)
    assert any(x["rule_id"] == "STOPP-C16" for x in r["not_assessed"])


def test_condition_gate_and_skipped_report():
    assert "STOPP-J2" in ids(check(["Actos"], conditions=["heart_failure"]))
    assert "STOPP-J2" not in ids(check(["Actos"], conditions=["diabetes"]))
    r = check(["Actos"])
    assert "STOPP-J2" in r["checks_needing_conditions"] and "STOPP-J2" not in ids(r)


def test_condition_exclusion():
    base = dict(answers={"dual_antiplatelet_over_4_weeks": True})
    assert "STOPP-C3" in ids(check(["Ecosprin 75", "Clopilet"], conditions=["previous_stroke"], **base))
    assert "STOPP-C3" not in ids(check(["Ecosprin 75", "Clopilet"], conditions=["previous_stroke", "coronary_stent"], **base))


def test_missing_medicine_rules():
    assert "START-F3" in ids(check(["Brufen"]))
    assert "START-F3" not in ids(check(["Brufen", "Pan 40"]))
    assert "START-B2" in ids(check(["Dolo 650"], conditions=["vascular_disease"]))
    assert "START-B2" not in ids(check(["Atorva"], conditions=["vascular_disease"]))


def test_missing_all_reports_what_is_absent():
    r = check(["Wysolone", "Fosamax"], answers={"steroid_long_term": True})
    f = [x for x in r["flags"] if x["rule_id"] == "START-H2"]
    assert f and "vitamin d" in f[0]["message"] and "bisphosphonate" not in f[0]["message"]


def test_absence_logic_on_stopp_rules():
    assert "STOPP-C7" in ids(check(["Clopilet"], conditions=["atrial_fibrillation"]))
    assert "STOPP-C7" not in ids(check(["Clopilet", "Eliquis"], conditions=["atrial_fibrillation"]))


def test_class_level_duplicate_and_anticholinergic_burden():
    assert "STOPP-A3" in ids(check(["Brufen", "Voveran"], answers={"taken_daily": True}))
    assert "STOPP-A3" not in ids(check(["Brufen", "Combiflam"], answers={"taken_daily": True}))
    assert "STOPP-M1" in ids(check(["Avil", "Oxytol"]))
    assert "STOPP-M1" not in ids(check(["Avil"]))


def test_not_assessable_never_fires_and_coverage_is_honest():
    na = {r["id"] for r in engine.RULES if r["category"] == "not_assessable"}
    r = check(["Digoxin", "Glycomet", "Lasix"], conditions=["heart_failure"])
    assert not (set(ids(r)) & na)
    cov = engine.coverage()
    assert cov["assessable"] + len(cov["not_assessable"]) == cov["total_rules"]
    assert cov["by_status"].get("verified", 0) == 0     # nothing is verified until a pharmacist signs off


def test_prototype_notice_while_unverified():
    assert check(["Ecosprin 75"], answers={"has_vascular_disease": False})["prototype_notice"]


# ---- API ----
def test_api_flow_questions_then_check():
    body = {"age": 72, "medicines": ["Dolo 650", "Combiflam", "Ecosprin 75"]}
    qs = client.post("/questions", json=body).json()["questions"]
    keys = {q["key"] for q in qs}
    assert {"has_vascular_disease", "aspirin_high_dose_long_term"} <= keys
    body["answers"] = {k: False for k in keys}
    r = client.post("/check", json=body)
    assert r.status_code == 200 and "STOPP-C16" in ids(r.json())
    assert client.post("/check", json={"age": 72, "medicines": []}).status_code == 422
    assert len(client.get("/conditions").json()["conditions"]) > 50
    assert client.get("/coverage").json()["assessable"] > 100


def test_flags_carry_why_and_source_detail():
    r = check(["Ecosprin 75"], answers={"has_vascular_disease": False})
    f = [x for x in r["flags"] if x["rule_id"] == "STOPP-C16"][0]
    assert "no proven benefit" in f["why"]
    assert f["source_detail"]["code"] == "STOPP C16" and f["source_detail"]["section"].startswith("Section C")


def test_find_in_text_matches_known_names_only():
    from app.engine import find_in_text
    found = find_in_text("Rx: Tab. DOLO-650 twice daily\nCombiflam after food. Xyzzyq")
    assert sorted(found) == ["combiflam", "dolo 650"]


def test_scan_reads_age_duration_and_merges_generic():
    from app.scan import read
    r = read("Age/Sex: 72/M\nDolo 650 (paracetamol) twice daily\nCombiflam for 6 months")
    assert r["age"] == 72
    assert sorted(r["found"]) == ["combiflam", "dolo 650"]
    assert "nsaid_long_term" in r["details"][1]["suggests"]


def test_indian_brand_is_found_and_needs_confirmation():
    from app.engine import find_in_text, normalize
    item = normalize(["Augmentin 625 Duo"])[0]
    assert item["match_type"] == "fuzzy"
    assert "amoxicillin" in item["ingredients"]
    assert "augmentin 625 duo tablet" in find_in_text("1. Augmentin 625 Duo Tablet twice daily")


def test_stray_letters_in_photo_text_are_not_medicines():
    from app.engine import find_in_text
    assert find_in_text("o o p 40 |\nTelma 40") == ["telma 40"]


def test_two_medicines_sharing_an_ingredient_raise_duplicate():
    from app import engine
    meds = engine.normalize(["pantoprazole + domperidone", "pantoprazole"])
    r = engine.run_checks(meds, 72, [], {})
    assert any(f["type"] == "duplicate" for f in r["flags"])
    meds = engine.normalize(["pantoprazole", "pantoprazole (2)"])
    r = engine.run_checks(meds, 72, [], {})
    assert any(f["type"] == "duplicate" for f in r["flags"])


def test_unlisted_brand_is_read_and_checked_with_typed_ingredients():
    from app import engine
    from app.scan import guess_brand
    assert guess_brand("Pretop-DSR Capsules\nPretop-DSR pin code-121003") == "Pretop-DSR"
    item = engine.normalize(["pretop-dsr = pantoprazole + domperidone"])[0]
    assert item["matched_name"] == "pretop-dsr"
    assert set(item["ingredients"]) == {"pantoprazole", "domperidone"}
