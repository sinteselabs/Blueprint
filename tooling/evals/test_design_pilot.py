"""Pilot path allowlist and retained failure evidence, without model calls."""

from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import subprocess
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from harness import Session
from pilot_design_handoff import main, parse_report, persist_documents


def proposal(extra=None):
    files = [{"path": name, "content": content} for name, content in (
        ("docs/research.md", "# Research\nDocumentation only."),
        ("docs/plan.md", "# Plan\n1. Catalog. Spec: `specs/01-01-catalog.md`"),
        ("docs/specs/01-01-catalog.md", "# Catalog\n- [ ] **AC-01:** Show public products."),
    )]
    if extra:
        files.append(extra)
    return json.dumps({"files": files})


class ReportParsingTests(unittest.TestCase):
    def test_single_fenced_report_with_preface_is_preserved(self):
        report = {"paraphrase": "Catalog", "findings": []}
        reply = "Review follows.\n\n```json\n" + json.dumps(report) + "\n```"
        self.assertEqual(parse_report(reply), report)

    def test_multiple_json_reports_are_ambiguous(self):
        report = '```json\n{"paraphrase":"Catalog","findings":[]}\n```'
        with self.assertRaises(ValueError):
            parse_report(report + "\n" + report)


class DocumentScopeTests(unittest.TestCase):
    def test_valid_documents_are_persisted_by_host(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            persist_documents(root, proposal())
            self.assertEqual(len(list(root.rglob("*.md"))), 3)

    def test_entire_proposal_is_validated_before_any_write(self):
        for name in ("../escape.md", "docs/../README.md", "src/server.js", "/tmp/escape.md", "docs/specs/C:stream.md", "docs/specs/01-01-CATALOG.md"):
            with self.subTest(name=name), tempfile.TemporaryDirectory() as folder:
                root = Path(folder)
                with self.assertRaises(ValueError):
                    persist_documents(root, proposal({"path": name, "content": "not permitted"}))
                self.assertEqual(list(root.iterdir()), [])

    def test_existing_artifact_is_not_overwritten(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "docs").mkdir()
            path = root / "docs/research.md"
            path.write_text("keep this", encoding="utf-8")
            with self.assertRaises(ValueError):
                persist_documents(root, proposal())
            self.assertEqual(path.read_text(encoding="utf-8"), "keep this")
            self.assertFalse((root / "docs/plan.md").exists())

    def test_revision_cannot_drop_or_rename_task_or_criterion(self):
        for change in ("criterion", "task"):
            with self.subTest(change=change), tempfile.TemporaryDirectory() as folder:
                root = Path(folder)
                prior = root / "prior-docs"
                (prior / "specs").mkdir(parents=True)
                (prior / "specs/01-01-catalog.md").write_text("- [ ] **AC-01:** Show products.", encoding="utf-8")
                files = json.loads(proposal())
                if change == "task":
                    files["files"][2]["path"] = "docs/specs/02-01-catalog.md"
                    files["files"][2]["content"] = "- [ ] **AC-01:** Show products."
                else:
                    files["files"][2]["content"] = "- [ ] **AC-02:** Show products."
                with self.assertRaises(ValueError):
                    persist_documents(root, json.dumps(files), prior)
                self.assertFalse((root / "docs").exists())


class FailureRetentionTests(unittest.TestCase):
    def run_case(self, root, commands, model=None, copy_error=None, playmaker=False, revision=None):
        argv = ["pilot_design_handoff.py", "--folder", str(root)]
        if playmaker:
            argv += ["--playmaker", str(root.parent / "playmaker.mjs")]
        if revision:
            argv += ["--revise-from", str(revision[0]), "--feedback", str(revision[1])]
        with patch("sys.argv", argv), patch("pilot_design_handoff.find_claude", return_value="test-cli"), \
             patch("pilot_design_handoff.subprocess.run", side_effect=commands), \
             patch("pilot_design_handoff.run", side_effect=model) as launch, redirect_stdout(io.StringIO()):
            if copy_error:
                with patch("pilot_design_handoff.shutil.copytree", side_effect=copy_error):
                    code = main()
            else:
                code = main()
        result = json.loads((root / "records/result.json").read_text(encoding="utf-8"))
        return code, result, launch

    def test_initialization_error_is_recorded(self):
        with tempfile.TemporaryDirectory() as folder:
            code, result, launch = self.run_case(Path(folder) / "pilot", [], copy_error=OSError("fixture missing"))
            self.assertEqual((code, result["status"], result["stage"]), (2, "unavailable", "initialization"))
            launch.assert_not_called()

    def test_revision_inputs_are_excluded_from_every_reviewer(self):
        with tempfile.TemporaryDirectory() as folder:
            base = Path(folder)
            previous = base / "previous"
            persist_documents(previous, proposal())
            feedback = base / "feedback.md"
            feedback.write_text("Clarify the existing contract.", encoding="utf-8")
            observed = []

            def model(cli, workspace, prompt, **kwargs):
                self.assertTrue(kwargs["read_only"])
                observed.append(kwargs["plugin"])
                if kwargs["plugin"]:
                    self.assertTrue((workspace / "prior-docs/plan.md").is_file())
                    self.assertTrue((workspace / "revision-feedback.md").is_file())
                    return Session(0, proposal())
                self.assertFalse((workspace / "prior-docs").exists())
                self.assertFalse((workspace / "revision-feedback.md").exists())
                return Session(0, json.dumps({"paraphrase": "Catalog", "findings": []}))

            success = SimpleNamespace(returncode=0, stdout="", stderr="")
            code, result, _ = self.run_case(base / "pilot", [success, success], model=model,
                                            revision=(previous, feedback))
            self.assertEqual((code, result["status"]), (0, "reviewed"))
            self.assertEqual(observed.count(True), 1)
            self.assertEqual(observed.count(False), 4)

    def test_baseline_timeout_keeps_partial_output(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder) / "pilot"
            timeout = subprocess.TimeoutExpired("node --test", 60, output=b"partial test output", stderr=b"partial error")
            code, result, launch = self.run_case(root, [SimpleNamespace(returncode=0, stdout="", stderr=""), timeout])
            saved = json.loads((root / "records/baseline-timeout.json").read_text(encoding="utf-8"))
            self.assertEqual((code, result["status"], result["stage"]), (2, "unavailable", "baseline"))
            self.assertEqual(saved["stdout"], "partial test output")
            self.assertEqual(saved["stderr"], "partial error")
            launch.assert_not_called()

    def test_agent_timeout_keeps_partial_transcript(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder) / "pilot"
            success = SimpleNamespace(returncode=0, stdout="", stderr="")
            timeout = subprocess.TimeoutExpired("test-cli", 900, output=b'{"type":"assistant"}', stderr=b"model interrupted")
            code, result, launch = self.run_case(root, [success, success], model=timeout)
            saved = json.loads((root / "records/author-timeout.json").read_text(encoding="utf-8"))
            self.assertEqual((code, result["status"], result["stage"]), (2, "unavailable", "planning"))
            self.assertIn("assistant", saved["stdout"])
            self.assertTrue(launch.call_args.kwargs["read_only"])

    def test_import_timeout_keeps_output_and_cannot_approve(self):
        with tempfile.TemporaryDirectory(prefix="blueprint-é-") as folder:
            root = Path(folder) / "pilot"
            success = SimpleNamespace(returncode=0, stdout="", stderr="")
            git_root = SimpleNamespace(returncode=0, stdout=str(root / "project") + "\n", stderr="")
            timeout = subprocess.TimeoutExpired("playmaker import", 60, output=b"partial draft")

            def model(*args, **kwargs):
                return Session(0, proposal() if kwargs["plugin"] else json.dumps({"paraphrase": "Catalog", "findings": []}))

            code, result, _ = self.run_case(root, [success, success, git_root, timeout], model=model, playmaker=True)
            self.assertEqual((code, result["status"], result["stage"]), (2, "unavailable", "handoff"))
            saved = json.loads((root / "records/playmaker-import-timeout.json").read_text(encoding="utf-8"))
            self.assertEqual(saved["stdout"], "partial draft")


if __name__ == "__main__":
    unittest.main()
