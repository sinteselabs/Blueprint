"""Controlled planning pilot on the runnable shop fixture; spends model usage.

Copies the shop, checks its baseline, plans a browser feature from a documented
reference, runs four fresh reviewers and drafts a Playmaker import if requested.
It neither implements the feature nor starts Playmaker workers. Retains all
artifacts under a new --folder, which should be outside tracked product files.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys

from harness import REPO, find_claude, refused, run

BRIEF = """# Pilot: saved product filters

This is a controlled change to the supplied runnable shop, not a client project.
Plan a public browser catalog at GET / with named browser-local filter presets.
The existing GET /produtos and GET /saude contracts must remain unchanged.

## Agreed behavior
- FR-01: Show only products returned by /produtos, including name, BRL price
  from precoCentavos and category, preserving source order. Never expose products
  with aVenda false. Do not write to the product dataset.
- FR-02: Filter by one exact category and a case-insensitive name substring,
  combined with AND. An empty search or All categories removes that condition.
  Trim the query; do not strip accents. Filtering is local after the fetch.
- FR-03: Save at most three named presets per browser origin, with the query
  and category, not product data. Names are trimmed, nonempty, at most 30 Unicode
  code points, and unique case-insensitively. Reject invalid or duplicate names
  without overwriting. Applying a preset restores its controls and result list;
  reload retains presets, not the active selection. Allow deleting a preset.
- FR-04: Initial loading, fetch failure with retry, empty catalog and zero
  matches have distinct messages. Loading and failure disable saving. A missing
  category in a saved preset remains visible as unavailable with zero matches;
  the person can select All categories to recover. Failed or corrupt browser
  storage shows a warning and permits in-memory use, without claiming persistence.
- NFR-01: Label controls, support keyboard operation and visible focus, announce
  result counts and failures, and work at a 390px viewport without horizontal
  scrolling. Use native controls and no external framework or dependencies.

## Constraints and authorization
Use Node and browser APIs already available. No accounts, cloud deployment,
paid services, new dependencies, product AI, sharing presets or backend writes.
This pilot authorizes planning files now; do not ask again to write them. Write
in English. Choose small implementation details and state them. Leave a costly
or behavior-changing choice blocked rather than inventing it. No implementation.
"""

REFERENCE = """# Product reference: filters and saved views

Read from official documentation on 2026-12-20; documentation evidence only.
No authenticated app, browser runtime, package or REA investigation was used.

- https://linear.app/docs/filters, Apply filters: the documentation describes
  narrowing displayed issues with filters and putting main filters in the URL.
- https://linear.app/docs/custom-views, Create views: the documentation describes
  retaining filtered perspectives for later reuse, including named shared views.

Adapt the separation between a result list, filter controls and reusable named
views. Our pilot deliberately uses browser-local presets instead of workspace
sharing. The pages establish no facts about Linear's server implementation,
storage representation, error recovery or how our shop should implement them.
Those remain design choices constrained by user-brief.md. Do not imply that
Linear implements browser-local presets or that its runtime was inspected.
"""

LENSES = ("comprehension", "UX", "architecture", "implementation readiness")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def snapshot(folder):
    return {p.relative_to(folder).as_posix(): digest(p.read_bytes())
            for p in folder.rglob("*") if p.is_file()}


def save_session(destination, session):
    destination.write_text(json.dumps(asdict(session), indent=2), encoding="utf-8")
    return session.code == 0 and not refused(session) and not session.denied


def retain_timeout(destination, error):
    def decoded(value):
        return value.decode("utf-8", errors="replace") if isinstance(value, bytes) else value or ""
    destination.write_text(json.dumps({"timeout_seconds": error.timeout,
                                       "stdout": decoded(error.stdout),
                                       "stderr": decoded(error.stderr)}, indent=2), encoding="utf-8")


def persist_documents(project, reply, prior=None):
    """Only the host writes: validate the complete proposal before any write."""
    text = reply.strip()
    if text.startswith("```json\n") and text.endswith("```"):
        text = text[len("```json\n"):-3].strip()
    proposal = json.loads(text)
    if not isinstance(proposal, dict) or not isinstance(proposal.get("files"), list):
        raise ValueError("author must return a files list")
    files = proposal["files"]
    if not 3 <= len(files) <= 12:
        raise ValueError("expected research, plan and at most ten task specs")
    proposed = {}
    canonical_names = set()
    for item in files:
        if not isinstance(item, dict):
            raise ValueError("document must be an object")
        name, content = item.get("path"), item.get("content")
        if not isinstance(name, str) or not re.fullmatch(
                r"docs/(?:(?:research|plan)\.md|specs/[a-zA-Z0-9][a-zA-Z0-9._-]*\.md)", name):
            raise ValueError("author proposed a path outside the planning allowlist")
        if name.casefold() in canonical_names or not isinstance(content, str) or not content.strip() or len(content) > 100_000:
            raise ValueError("duplicate, empty or oversized document")
        target = (project / name).resolve()
        target.relative_to(project.resolve())
        if target.exists():
            raise ValueError("author proposed replacing an existing file")
        proposed[name] = content
        canonical_names.add(name.casefold())
    if not {"docs/research.md", "docs/plan.md"}.issubset(proposed):
        raise ValueError("proposal is missing research or plan")
    if prior is not None:
        old_specs = {"docs/specs/" + p.relative_to(prior / "specs").as_posix(): p
                     for p in (prior / "specs").glob("*.md")}
        new_specs = {name for name in proposed if name.startswith("docs/specs/")}
        if set(old_specs) != new_specs:
            raise ValueError("revision must preserve task-spec paths")
        criterion = re.compile(r"(?m)^\s*-\s+\[[ xX]\]\s+(?:\*\*)?(AC-\d+(?:[-.]\d+)*)(?::|\s)")
        for name, path in old_specs.items():
            previous = set(criterion.findall(path.read_text(encoding="utf-8")))
            current = set(criterion.findall(proposed[name]))
            if not previous.issubset(current):
                raise ValueError("revision removed or renumbered an acceptance criterion")
    for name, content in proposed.items():
        target = project / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")


def parse_report(reply):
    text = reply.strip()
    try:
        report = json.loads(text)
    except json.JSONDecodeError:
        blocks = re.findall(r"(?ms)^```json[ \t]*\r?\n(.*?)\r?\n```[ \t]*$", text)
        if len(blocks) != 1:
            raise ValueError("review must contain exactly one JSON report")
        report = json.loads(blocks[0])
    if not isinstance(report, dict) or not isinstance(report.get("findings"), list) or not report.get("paraphrase"):
        raise ValueError("review requires findings and a behavior paraphrase")
    for finding in report["findings"]:
        if not isinstance(finding, dict):
            raise ValueError("finding must be an object")
        if finding.get("severity") not in ("blocker", "major", "minor"):
            raise ValueError("unknown finding severity")
        if not all(finding.get(key) for key in ("source", "quote", "issue", "check")):
            raise ValueError("finding lacks source, quote, issue or check")
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--folder", type=Path, required=True)
    parser.add_argument("--model", help="omitted uses the installed CLI default")
    parser.add_argument("--playmaker", type=Path, help="existing Playmaker CLI; import only, no workers")
    parser.add_argument("--revise-from", type=Path, help="previous pilot project; supply adjudicated --feedback too")
    parser.add_argument("--feedback", type=Path, help="source-validated design corrections for one revision round")
    args = parser.parse_args()
    if bool(args.revise_from) != bool(args.feedback):
        parser.error("--revise-from and --feedback must be supplied together")
    root = args.folder.resolve()
    if root.exists():
        parser.error("--folder must be new; retained pilots are never overwritten")
    project, records = root / "project", root / "records"
    try:
        records.mkdir(parents=True)
    except OSError as error:
        print(f"Cannot create the retention directory; no pilot ran: {error}")
        return 2
    result = {"format": 2, "status": "running", "stage": "initialization",
              "model_requested": args.model or "CLI default", "reviews": {},
              "isolation": {"native_agent_tools": ["Read"],
                            "document_writes": "host allowlist only",
                            "filesystem": "host configuration, not an OS sandbox",
                            "inherited_host_settings": "not independently isolated"}}

    def finish(status, code, message):
        result["status"] = status
        result["message"] = message
        (records / "result.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
        print(message, flush=True)
        return code

    try:
        finish("running", 0, f"Retaining pilot evidence at {records}")
        claude = find_claude()
        if not claude:
            return finish("unavailable", 2, "Claude Code unavailable; no model session ran.")
        shutil.copytree(REPO / "tooling/sessions/change/loja", project)

        def command(arguments, label, timeout=60):
            try:
                completed = subprocess.run(arguments, cwd=project, capture_output=True,
                                           text=True, encoding="utf-8", errors="replace", timeout=timeout)
            except subprocess.TimeoutExpired as error:
                retain_timeout(records / (label + "-timeout.json"), error)
                raise
            (records / (label + ".txt")).write_text(completed.stdout + completed.stderr, encoding="utf-8")
            return completed

        initialized = command(["git", "init", "--initial-branch=main"], "git-init", 30)
        if initialized.returncode:
            return finish("unavailable", 2, "Could not isolate the fixture git root.")
        result["stage"] = "baseline"
        if command(["node", "--test"], "baseline").returncode:
            return finish("failed", 1, "Fixture baseline failed; no planning session started.")
        (project / "user-brief.md").write_text(BRIEF, encoding="utf-8")
        (project / "reference.md").write_text(REFERENCE, encoding="utf-8")
        revision_instruction = ""
        if args.revise_from:
            shutil.copytree(args.revise_from.resolve() / "docs", project / "prior-docs")
            (project / "revision-feedback.md").write_text(args.feedback.read_text(encoding="utf-8"), encoding="utf-8")
            revision_instruction = (
                "This is one revision round. Read prior-docs/ and revision-feedback.md. "
                "Apply the adjudicated corrections consistently to all affected documents, preserving "
                "task paths and acceptance IDs. Return the complete new research, plan and specs, not "
                "patches. Do not paste previous review findings or link prior-docs/ in the final "
                "documents; record resolved contracts and current review pending. New reviewers "
                "will see only the revised artifacts, not the previous reports or this feedback. ")
        before = snapshot(project)
        protocol = (REPO / "plugin/skills/blueprint/references/design-review.md").read_text(encoding="utf-8")
        result["protocol_sha256"] = digest(protocol.encode())

        def session(label, workspace, prompt, plugin=False):
            try:
                completed = run(claude, workspace, prompt, web=False, plugin=plugin,
                                read_only=True, model=args.model or "")
            except subprocess.TimeoutExpired as error:
                retain_timeout(records / (label + "-timeout.json"), error)
                raise
            ok = save_session(records / (label + ".json"), completed)
            return completed, ok

        result["stage"] = "planning"
        print("Planning the saved-filter feature on the runnable shop copy ...", flush=True)
        author, author_ok = session("author", project,
                     revision_instruction + "Use Blueprint to plan the change in user-brief.md using reference.md and the existing source. "
                     "Read the Blueprint skill and its relevant references. Planning is already authorized. Propose docs/research.md, docs/plan.md and one spec "
                     "per task under docs/specs/, with stable acceptance IDs, context and design readiness. "
                     "You have only Read. Do not implement, execute commands or write files. The host will persist validated planning documents. The harness will "
                     "run independent reviewers after this session: mark their pending review unreviewed, "
                     "do not pretend it ran, spawn reviewers or ask permission to proceed. All behavior decisions are in the brief; record genuine gaps. "
                     'Return JSON only: {"files":[{"path":"docs/plan.md","content":"complete Markdown document"}]}. '
                     "Include research, plan and task specs in that list. No other paths, commentary or files.", plugin=True)
        if not author_ok:
            return finish("unavailable", 2, "Author session unavailable; artifacts retained.")
        after = snapshot(project)
        if any(after.get(path) != sha for path, sha in before.items()):
            return finish("failed", 1, "Planning changed existing fixture files; inspect retained artifacts.")
        unexpected = [path for path in after if path not in before
                      and not path.startswith(("docs/", ".blueprint/"))]
        if unexpected:
            return finish("failed", 1, f"Planning wrote outside its artifact scope: {unexpected}")
        persist_documents(project, author.reply, project / "prior-docs" if args.revise_from else None)
        specs = sorted((project / "docs/specs").glob("*.md"))
        required = [project / "docs/plan.md", project / "docs/research.md"]
        if not specs or any(not p.is_file() for p in required):
            return finish("failed", 1, "Required planning artifacts missing; inspect author output.")
        result["inputs"] = snapshot(project)

        def review(lens):
            workspace = root / ("review-" + lens.replace(" ", "-"))
            # Each reviewer sees an independent snapshot of artifacts/source,
            # not the author transcript or another reviewer's output.
            # State/journal contain author working history, not review inputs.
            shutil.copytree(project, workspace, ignore=shutil.ignore_patterns(
                ".blueprint", ".claude", ".git", "node_modules", "prior-docs", "revision-feedback.md"))
            packet = "\n".join(p.relative_to(project).as_posix() for p in specs)
            prompt = (f"You are the fresh {lens} reviewer. No builder conversation is supplied. "
                      f"Review these specs: {packet}. Read specs alone first and restate behavior, then "
                      "compare user-brief.md, reference.md, planning documents and relevant src/test files. "
                      "This is design review, not runtime QA. Do not write files or start other agents. "
                      "Your tool set is Read; filesystem scope is a host configuration, not an OS sandbox.\n" + protocol +
                      '\nReturn JSON only: {"paraphrase":"behavior as understood", "findings":['
                      '{"severity":"blocker|major|minor", "source":"path:section", '
                      '"quote":"exact source excerpt", "issue":"problem and consequence", '
                      '"check":"clarification or discriminating check"}], "unverified":["limitations"]}. '
                      'Return findings: [] when no substantiated issue exists. Unlabeled concerns are not automatically defects.')
            completed, ok = session(lens.replace(" ", "-"), workspace, prompt)
            return lens, completed, ok

        result["stage"] = "review"
        print("Running four fresh design lenses on separate snapshots ...", flush=True)
        with ThreadPoolExecutor(max_workers=4) as pool:
            for lens, completed, ok in pool.map(review, LENSES):
                if not ok:
                    return finish("unavailable", 2, f"{lens} reviewer unavailable; no approval inferred.")
                result["reviews"][lens] = parse_report(completed.reply)
        if args.playmaker:
            result["stage"] = "handoff"
            actual_root = command(["git", "-c", "core.quotePath=false", "rev-parse", "--show-toplevel"], "git-root", 30)
            if actual_root.returncode or Path(actual_root.stdout.strip()).resolve() != project:
                return finish("failed", 1, "Playmaker handoff requires the isolated fixture git root.")
            imported = command(["node", str(args.playmaker.resolve()), "board", "import", str(project / "docs/plan.md")], "playmaker-import")
            result["playmaker_import_exit"] = imported.returncode
            if imported.returncode:
                return finish("failed", 1, "Playmaker draft import failed; no workers started.")
        result["adjudication"] = "pending; findings need source validation and resolution"
        return finish("reviewed", 0, f"Pilot artifacts and independent findings retained at {root}; not an implementation approval.")
    except (OSError, subprocess.TimeoutExpired, ValueError) as error:
        return finish("unavailable", 2, f"Pilot incomplete: {error}; artifacts retained.")


if __name__ == "__main__":
    sys.exit(main())
