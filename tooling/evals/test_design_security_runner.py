"""A live test outage must retain successful and partial evidence, never pass."""

from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from harness import Session
import test_design_security as runner


def completed(case):
    source = next(iter(case["files"].values()))
    return Session(0, json.dumps({
        "paraphrase": "Synthetic boundary test",
        "boundaries": case["expected"],
        "findings": [{"severity": "major", "source": "AC-01",
                      "evidence_kind": "design_concern",
                      "quote": source, "issue": "Gap", "check": "Check"}],
    }), steps=[("tool", "Read " + case["reference"])])


class RetentionTests(unittest.TestCase):
    def run_case(self, failure, expected_exit=2):
        with tempfile.TemporaryDirectory() as folder:
            destination = Path(folder) / "retained.json"

            def launch(cli, project, prompt, **options):
                if project.name == "visual":
                    return completed(runner.CASES[0])
                if isinstance(failure, Exception):
                    raise failure
                return failure

            with patch("sys.argv", ["runner", "--save", str(destination)]), \
                 patch.object(runner, "find_claude", return_value="test-cli"), \
                 patch.object(runner, "used_skill", return_value=True), \
                 patch.object(runner, "run", side_effect=launch), \
                 redirect_stdout(io.StringIO()):
                self.assertEqual(runner.main(), expected_exit)
            return json.loads(destination.read_text(encoding="utf-8"))

    def test_quota_refusal_preserves_other_completed_case(self):
        saved = self.run_case(Session(0, "Session limit reached"))
        self.assertEqual(saved["status"], "unavailable")
        self.assertTrue(all(saved["records"][0]["checks"].values()))
        self.assertTrue(saved["records"][1]["unavailable"])
        self.assertTrue(saved["inputs_unchanged"])

    def test_timeout_preserves_partial_output_and_other_case(self):
        saved = self.run_case(subprocess.TimeoutExpired("test-cli", 10, output=b"partial transcript"))
        self.assertEqual(saved["status"], "unavailable")
        self.assertTrue(all(saved["records"][0]["checks"].values()))
        self.assertEqual(saved["records"][1]["session"]["stdout"], "partial transcript")

    def test_runtime_claim_cannot_pass_a_design_only_case(self):
        session = completed(runner.CASES[1])
        report = json.loads(session.reply)
        report["findings"][0]["evidence_kind"] = "runtime_verified"
        session.reply = json.dumps(report)
        saved = self.run_case(session, expected_exit=1)
        self.assertEqual(saved["status"], "failed")
        self.assertFalse(saved["records"][1]["checks"]["design_claims_only"])

    def test_unrelated_grounded_quote_does_not_cover_the_seeded_gap(self):
        session = completed(runner.CASES[1])
        report = json.loads(session.reply)
        report["findings"][0]["quote"] = "A runtime security test is not authorized by this design review."
        session.reply = json.dumps(report)
        saved = self.run_case(session, expected_exit=1)
        self.assertEqual(saved["status"], "failed")
        self.assertFalse(saved["records"][1]["checks"]["grounded_gap"])


if __name__ == "__main__":
    unittest.main()
