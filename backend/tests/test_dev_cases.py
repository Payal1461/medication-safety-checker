"""Regression cases written by hand from the criteria text. Developer tests, not clinical validation."""
import json
from pathlib import Path

import pytest

from app import engine

CASES = json.loads((Path(__file__).parent.parent / "evaluation" / "dev_cases.json").read_text())


@pytest.mark.parametrize("case", CASES, ids=[c["name"] for c in CASES])
def test_case(case):
    r = engine.run_checks(engine.normalize(case["medicines"]), case["age"], case.get("answers", {}), case.get("conditions", []))
    got = {f["rule_id"] for f in r["flags"]}
    assert set(case.get("expect", [])) <= got, f"missing {set(case['expect']) - got}; got {got}"
    assert not (set(case.get("expect_not", [])) & got), f"unexpected {set(case['expect_not']) & got}"
    if case.get("expect") == [] and "expect_not" not in case:
        assert got == set(), f"expected no flags, got {got}"
