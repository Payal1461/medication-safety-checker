from evaluation.evaluate import score, parse_answers


def test_precision_recall_worked_example():
    # 10 real problems; tool raises 8 flags: 6 correct, 2 false alarms; 4 real problems missed
    gold = [{"a", "b", "c", "d", "e"}, {"f", "g", "h", "i", "j"}]
    pred = [{"a", "b", "c", "x"}, {"f", "g", "h", "y"}]
    r = score(pred, gold)
    assert (r["tp"], r["fp"], r["fn"]) == (6, 2, 4)
    assert round(r["precision"], 2) == 0.75 and round(r["recall"], 2) == 0.60


def test_clean_prescriptions_counted():
    r = score([set(), {"a"}], [set(), set()], clean=[True, True])
    assert r["clean_prescriptions"] == 2 and r["clean_with_no_flag"] == 1


def test_parse_answers():
    assert parse_answers("a=yes;b=no") == {"a": True, "b": False}
