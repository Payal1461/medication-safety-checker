"""Data integrity: every rule token, condition and question must resolve."""
import csv
import json
from pathlib import Path

from app import engine
from tools import build_rules

DATA = Path(engine.__file__).parent / "data"


def test_rules_json_matches_generator():
    assert json.loads((DATA / "rules.json").read_text()) == build_rules.build()


def test_all_tokens_conditions_and_questions_resolve():
    assert build_rules.validate(engine.RULES) == []


def test_every_assessable_rule_has_message_question_source():
    for r in engine.RULES:
        if r["category"] == "not_assessable":
            assert r["reason"]
        else:
            assert r["message"] and r["question"] and r["source"]


def test_no_empty_classes_and_unique_drug_names():
    assert all(v for k, v in engine.CLASSES.items())
    names = [row["name"] for row in csv.DictReader(open(DATA / "drugs.csv", encoding="utf-8"))]
    assert len(names) == len(set(names))


def test_every_assessable_rule_has_plain_why_and_structured_source():
    for r in engine.RULES:
        if r["category"] == "not_assessable":
            continue
        assert len(r["why"]) > 20, r["id"]
        d = r["source_detail"]
        assert d["code"] and d["section"] and d["citation"], r["id"]
        if r["id"] != "DUP-001":
            assert d["url"].startswith("https://"), r["id"]
