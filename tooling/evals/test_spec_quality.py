"""Exercise the grader with grounded, misleading and malformed reports."""

import json
import unittest

from spec_quality import CASES, grade, summarize


def report(case, gaps):
    return json.dumps({
        "behaviors": [{"criterion": f"AC-0{i}", "behavior": f"Behavior {i}"} for i in range(1, 4)],
        "findings": [{"criterion": criterion,
                      "quote": next(line[2:] for line in case["spec"].splitlines() if line.startswith(f"- {criterion}:")),
                      "question": "Which behavior applies?"} for criterion in gaps],
    })


class GraderTests(unittest.TestCase):
    def test_finds_seeded_gaps_and_does_not_reward_duplicates(self):
        score = grade(CASES[0], report(CASES[0], ["AC-01", "AC-01", "AC-02"]))
        self.assertEqual((score["hits"], score["misses"]), (2, 0))

    def test_reports_unnecessary_findings_on_complete_spec(self):
        score = grade(CASES[1], report(CASES[1], ["AC-02"]))
        self.assertEqual((score["hits"], score["false_positives"]), (0, 1))

    def test_clean_spec_with_no_findings_passes(self):
        score = grade(CASES[1], report(CASES[1], []))
        self.assertEqual((score["misses"], score["false_positives"]), (0, 0))

    def test_unlabeled_findings_wait_for_adjudication(self):
        score = grade(CASES[0], report(CASES[0], ["AC-03"]))
        self.assertEqual((score["false_positives"], score["unexpected"]), (0, 1))

    def test_fabricated_or_misattributed_evidence_is_not_a_hit(self):
        for quote in ("The document says something it does not say.", "A button labeled Export starts the download with Enter or Space"):
            payload = json.loads(report(CASES[0], ["AC-01"]))
            payload["findings"][0]["quote"] = quote
            score = grade(CASES[0], json.dumps(payload))
            self.assertEqual((score["hits"], score["ungrounded"]), (0, 1))

    def test_incomplete_or_malformed_report_is_invalid(self):
        for reply in ("not json", "[]", "null", '{"behaviors":[],"findings":[]}', '{"behaviors":[null],"findings":[]}'):
            self.assertFalse(grade(CASES[0], reply)["valid"])

    def test_invalid_reports_cannot_improve_recall_by_disappearing(self):
        session = {"reply": "invalid", "seconds": 1, "cost": 0}
        summary = summarize([{"mode": "specialist", "case": CASES[0], "session": session}])["specialist"]
        self.assertEqual(summary["invalid"], 1)
        self.assertEqual(summary["seeded_gap_recall"], 0)


if __name__ == "__main__":
    unittest.main()
