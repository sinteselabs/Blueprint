"""Exercise the grader with grounded, misleading and malformed reports."""

import json
from contextlib import redirect_stdout
import io
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from spec_quality import CASES, grade, main, summarize
from harness import Session


def report(case, gaps):
    return json.dumps({
        "behaviors": [{"criterion": f"AC-0{i}", "behavior": f"Behavior {i}"} for i in range(1, 4)],
        "findings": [{"criterion": criterion,
                      "quote": next(line[2:] for line in case["spec"].splitlines() if line.startswith(f"- {criterion}:")),
                      "question": "Which behavior applies?"} for criterion in gaps],
    })


class GraderTests(unittest.TestCase):
    def test_staged_handoff_pair_has_grounded_labels_and_complete_control(self):
        gaps, complete = CASES[2:]
        self.assertEqual(gaps["id"], "handoff-gaps")
        self.assertEqual(complete["id"], "handoff-complete")
        self.assertEqual(grade(gaps, report(gaps, gaps["gaps"]))["hits"], 3)
        self.assertEqual(grade(complete, report(complete, []))["false_positives"], 0)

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


class AvailabilityTests(unittest.TestCase):
    def test_refused_zero_exit_is_not_a_completed_experiment(self):
        with tempfile.TemporaryDirectory() as folder:
            destination = Path(folder) / "result.json"
            with patch("sys.argv", ["spec_quality.py", "--run", "--save", str(destination)]), \
                 patch("spec_quality.find_claude", return_value="test-cli"), \
                 patch("spec_quality.subprocess.run", return_value=SimpleNamespace(stdout="test-cli 1")), \
                 patch("spec_quality.run", return_value=Session(0, "You have reached your usage limit")) as launch, \
                 redirect_stdout(io.StringIO()):
                result = main()
            saved = json.loads(destination.read_text(encoding="utf-8"))
            self.assertEqual(result, 2)
            self.assertEqual(saved["status"], "unavailable")
            self.assertEqual(saved["records"], [])
            self.assertEqual(launch.call_count, 1)
            self.assertIn("usage limit", saved["unavailable_sessions"][0]["session"]["reply"])

    def test_partial_success_survives_refusal_and_replay_stays_incomplete(self):
        with tempfile.TemporaryDirectory() as folder:
            destination = Path(folder) / "result.json"
            attempts = [Session(0, report(CASES[0], ["AC-01", "AC-02"])),
                        Session(0, "Session limit reached")]
            with patch("sys.argv", ["spec_quality.py", "--run", "--save", str(destination)]), \
                 patch("spec_quality.find_claude", return_value="test-cli"), \
                 patch("spec_quality.subprocess.run", return_value=SimpleNamespace(stdout="test-cli 1")), \
                 patch("spec_quality.run", side_effect=attempts), redirect_stdout(io.StringIO()):
                self.assertEqual(main(), 2)
            saved = json.loads(destination.read_text(encoding="utf-8"))
            self.assertEqual(len(saved["records"]), 1)
            self.assertEqual(len(saved["unavailable_sessions"]), 1)
            self.assertEqual(summarize(saved["records"])["generalist"]["invalid"], 0)
            output = io.StringIO()
            with patch("sys.argv", ["spec_quality.py", "--replay", str(destination)]), redirect_stdout(output):
                self.assertEqual(main(), 2)
            self.assertEqual(json.loads(output.getvalue())["status"], "unavailable")


if __name__ == "__main__":
    unittest.main()
