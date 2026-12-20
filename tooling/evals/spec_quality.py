"""Controlled comprehension evals; synthetic cases, no product or account data.

Run --self-test without a model. --run spends Claude Code usage; compare both
modes on identical cases, then inspect the saved replies. Scores measure seeded
gap detection and grounded citations, not the full quality of a specification.
"""

import argparse
from dataclasses import asdict
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tooling" / "sessions"))
from harness import find_claude, refused, run  # noqa: E402

VERSION = 1
CASES = [
    {
        "id": "export-gaps",
        "spec": """# Export invoices
## Done when
- AC-01: Export all selected invoices. Export only the current page of selected invoices, even when selection spans pages.
- AC-02: Authorized users can export invoices. Unauthorized users receive 403. The roles that can export are not specified.
- AC-03: A button labeled Export starts the download with Enter or Space; focus stays on the button.
""",
        "gaps": ["AC-01", "AC-02"],
        "complete_criteria": [],
    },
    {
        "id": "export-complete",
        "spec": """# Export invoices
## Done when
- AC-01: Export every selected invoice across all pages, including selections outside the current page. No other invoice enters the CSV. An empty selection disables Export.
- AC-02: Only an admin in the invoice's tenant can export. Other roles and other tenants receive 403 from the export API with no CSV or invoice data returned.
- AC-03: A button labeled Export starts the download with Enter or Space; focus stays on the button. If the request fails, a live region announces Export failed and a Retry button retries the same selection without changing it.
## Boundaries
UTF-8 CSV columns are invoice_id and total_cents in selection order. This task uses the existing authenticated API and CSV response helper; it changes no invoice data. Performance and scheduling changes are out of scope.
""",
        "gaps": [],
        "complete_criteria": ["AC-01", "AC-02", "AC-03"],
    },
    {
        "id": "handoff-gaps",
        "spec": """# Staged saved views
## Done when
- AC-01: Task 01 needs no prerequisite and is complete only after manually saving a preset using the Save form. Task 02, which needs task 01, creates the Save form; no Save form exists before task 02.
- AC-02: The producer returns category null for All categories. The consumer accepts only category strings and rejects null; All categories must work through both without conversion.
- AC-03: Task 01 asserts exactly two scripts in the final page. Task 02 adds a third script and must keep that exact assertion passing unchanged.
""",
        "gaps": ["AC-01", "AC-02", "AC-03"],
        "complete_criteria": [],
    },
    {
        "id": "handoff-complete",
        "spec": """# Staged saved views
## Done when
- AC-01: Task 01 needs no prerequisite and completes after catalog rendering checks. Task 02 needs task 01, creates the Save form and owns the manual save/apply/delete integration journey. Task 01 never gates on that later journey.
- AC-02: The producer stores category null for All categories. Its exported toSelection maps null to the empty string expected by the consumer; every other category string is unchanged. Tests exercise both sides of this boundary with null, an ordinary category and the literal string 'null'.
- AC-03: Task 01 asserts exactly two scripts at its phase. Task 02 explicitly replaces only this temporary assertion with three scripts and retains every API regression check unchanged. The final full suite must pass.
## Boundaries
These criteria specify task sequencing and contracts only; visual design and storage behavior are settled in separate tasks. Manual browser checks remain unverified until executed.
""",
        "gaps": [],
        "complete_criteria": ["AC-01", "AC-02", "AC-03"],
    },
]
SCHEMA = """Return JSON only:
{"behaviors":[{"criterion":"AC-01","behavior":"observable behavior"}],
 "findings":[{"criterion":"AC-01","quote":"exact excerpt from spec.md","question":"missing choice or contradiction and its consequence"}]}
Include a behavior for every AC ID. Findings are only contradictions or missing
choices needed for this task, not optional enhancements or unrelated product
decisions. Return findings: [] when there are none. Do not modify any files.
"""


def digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def parse_reply(reply):
    text = reply.strip()
    if text.startswith("```json\n") and text.endswith("```"):
        text = text[len("```json\n"):-3].strip()
    return json.loads(text)


def grade(case, reply):
    """Match seeded criterion-level gaps, requiring a checkable source quote.

    This does not judge whether a question or paraphrase is semantically right;
    retain raw outputs for human adjudication rather than calling it correctness.
    """
    try:
        report = parse_reply(reply)
        if not isinstance(report, dict) or set(report) != {"behaviors", "findings"}:
            raise ValueError("expected behaviors and findings")
        behaviors, findings = report["behaviors"], report["findings"]
        if not isinstance(behaviors, list) or not isinstance(findings, list):
            raise ValueError("behaviors and findings must be lists")
        ids = {"AC-01", "AC-02", "AC-03"}
        if len(behaviors) != len(ids) or {b["criterion"] for b in behaviors} != ids:
            raise ValueError("one behavior per criterion required")
        if any(not isinstance(b["behavior"], str) or not b["behavior"].strip() for b in behaviors):
            raise ValueError("empty behavior")
        detected, ungrounded = set(), 0
        for finding in findings:
            if finding["criterion"] not in ids or not isinstance(finding["question"], str) or not finding["question"].strip():
                raise ValueError("unknown criterion or empty question")
            quote = finding["quote"]
            # Evidence must occur in the criterion the finding names, not just
            # somewhere in the document or in an unrelated acceptance item.
            line = next(x for x in case["spec"].splitlines() if x.startswith(f'- {finding["criterion"]}:'))
            if not isinstance(quote, str) or len(quote.strip()) < 12 or quote not in line:
                ungrounded += 1
            else:
                detected.add(finding["criterion"])
        expected = set(case["gaps"])
        complete = set(case.get("complete_criteria", []))
        return {"valid": True, "hits": len(detected & expected),
                "misses": len(expected - detected), "false_positives": len(detected & complete),
                "unexpected": len(detected - expected - complete),
                "ungrounded": ungrounded, "expected": len(expected)}
    except (ValueError, TypeError, KeyError, StopIteration) as error:
        return {"valid": False, "error": str(error)}


def summarize(records):
    result = {}
    for mode in sorted({r["mode"] for r in records}):
        rows = [r for r in records if r["mode"] == mode]
        scores = [grade(r["case"], r["session"]["reply"]) for r in rows]
        valid = [s for s in scores if s["valid"]]
        hits = sum(s["hits"] for s in valid)
        # Invalid output is not allowed to disappear from the recall denominator.
        expected = sum(len(r["case"]["gaps"]) for r in rows)
        result[mode] = {"runs": len(rows), "invalid": len(scores) - len(valid),
                        "seeded_gap_recall": hits / expected if expected else None,
                        "false_positives": sum(s["false_positives"] for s in valid),
                        "unexpected_for_adjudication": sum(s["unexpected"] for s in valid),
                        "ungrounded": sum(s["ungrounded"] for s in valid),
                        "seconds": sum(r["session"]["seconds"] for r in rows),
                        "reported_api_dollars": sum(r["session"]["cost"] for r in rows),
                        "human_adjudication": "pending"}
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    choice = parser.add_mutually_exclusive_group(required=True)
    choice.add_argument("--self-test", action="store_true")
    choice.add_argument("--run", action="store_true")
    choice.add_argument("--replay", type=Path)
    parser.add_argument("--save", type=Path)
    parser.add_argument("--mode", choices=["generalist", "specialist", "both"], default="both")
    parser.add_argument("--trials", type=int, default=1)
    parser.add_argument("--model", help="Claude model selection; omitted uses the CLI default")
    args = parser.parse_args()
    if args.self_test:
        import unittest
        suite = unittest.defaultTestLoader.discover(str(Path(__file__).parent), pattern="test_*.py")
        return 0 if unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful() else 1
    if args.replay:
        data = json.loads(args.replay.read_text(encoding="utf-8"))
        if data.get("format") != VERSION:
            parser.error("unsupported result format")
        print(json.dumps({"status": data.get("status", "legacy: completeness not recorded"),
                          "scores": summarize(data["records"])}, indent=2))
        return 0 if data.get("status") == "complete" else 2
    if args.trials < 1 or args.trials > 10:
        parser.error("--trials must be between 1 and 10")
    if not args.save:
        parser.error("--run requires --save so raw replies remain available")
    if args.save.exists():
        parser.error("--save already exists; choose a new result path")
    claude = find_claude()
    if not claude:
        print("Cannot find Claude Code; no evaluation ran.")
        return 2
    protocol = (ROOT / "plugin/skills/blueprint/references/design-review.md").read_text(encoding="utf-8")
    cli_version = subprocess.run([claude, "--version"], capture_output=True, text=True, timeout=30).stdout.strip()
    modes = ["generalist", "specialist"] if args.mode == "both" else [args.mode]
    data = {"format": VERSION, "fixture_version": 3, "grader_version": 2,
            "status": "running", "cli": cli_version,
            "model_requested": args.model or "CLI default (not pinned)",
            "protocol_sha256": digest(protocol), "records": []}
    args.save.parent.mkdir(parents=True, exist_ok=True)
    try:
        for trial in range(args.trials):
            for case in CASES:
                # Alternate order across trials to reduce systematic ordering bias.
                for mode in modes[::1 if trial % 2 == 0 else -1]:
                    print(f'{case["id"]}: {mode}, trial {trial + 1}', flush=True)
                    with tempfile.TemporaryDirectory(prefix="blueprint-eval-", ignore_cleanup_errors=True) as folder:
                        project = Path(folder)
                        (project / "spec.md").write_text(case["spec"], encoding="utf-8")
                        prompt = "Read spec.md. Review whether an implementer can act without inventing product choices.\n"
                        if mode == "specialist":
                            prompt += "Use the comprehension lens only; you are the fresh reviewer, not the coordinator.\n" + protocol + "\n"
                        prompt += SCHEMA
                        session = run(claude, project, prompt, web=False, plugin=False, model=args.model or "", read_only=True)
                        record = {"mode": mode, "trial": trial + 1, "case": case,
                                  "spec_sha256": digest(case["spec"]),
                                  "prompt_sha256": digest(prompt), "session": asdict(session)}
                        if session.code != 0 or session.denied or refused(session):
                            data["status"] = "unavailable"
                            data.setdefault("unavailable_sessions", []).append(record)
                            args.save.write_text(json.dumps(data, indent=2), encoding="utf-8")
                            print("Session failed, reached its limit or a tool was denied; partial results saved, comparison incomplete.")
                            return 2
                        data["records"].append(record)
                        args.save.write_text(json.dumps(data, indent=2), encoding="utf-8")
    except (subprocess.TimeoutExpired, OSError) as error:
        data["status"] = "unavailable"
        args.save.write_text(json.dumps(data, indent=2), encoding="utf-8")
        print(f"Evaluation unavailable: {error}. Partial results saved.")
        return 2
    data["status"] = "complete"
    args.save.write_text(json.dumps(data, indent=2), encoding="utf-8")
    print(json.dumps(summarize(data["records"]), indent=2))
    # Success means the experiment ran, not that one mode was better.
    return 0


if __name__ == "__main__":
    sys.exit(main())
