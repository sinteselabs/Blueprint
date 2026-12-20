# Evaluating specification quality

This is repository tooling, never shipped in the plugin or npm package.
The first experiment compares a generalist review with Blueprint's independent
comprehension protocol on the same synthetic specs. Both receive the same task
and output format. Each starts in a fresh temporary project, with only the spec
on disk, the Read tool, no plugin and strict MCP configuration. The specialist
alone receives the review protocol. Answers and seeded gap labels stay outside
the candidate folder and prompt. The host's read boundary is inherited from
the session harness; this is not an OS sandbox or a proof of every isolation
property of every supported agent.

## Commands

No model or network needed for grader regression tests:

```
python tooling/evals/spec_quality.py --self-test
```

The following spends the installed Claude Code account's usage (eight sessions
per trial). Results contain raw replies and must be saved outside versioned
product files. Pick a new path; the runner refuses to replace an existing one.

```
python tooling/evals/spec_quality.py --run --save .blueprint-eval/run-01.json
python tooling/evals/spec_quality.py --run --trials 3 --model MODEL_ID --save .blueprint-eval/run-02.json
python tooling/evals/spec_quality.py --replay .blueprint-eval/run-01.json
```

`--mode generalist` or `--mode specialist` runs one arm. Without a model
selection, the record explicitly says that the CLI default was not pinned.
Protocol, prompt and spec hashes, CLI version, requested model, raw responses,
observed model IDs when the CLI reports them,
tool steps, API-equivalent dollars and elapsed agent time are retained. A
session failure or denied action saves partial results and exits 2; it does
not become a completed comparison. Exit 0 means the experiment ran, not that
specialists improved quality. Replay checks saved replies without spending
another session.

Usage-limit refusals count as unavailable even when the CLI exits 0. Failed,
denied and refused attempts are retained under `unavailable_sessions`, outside
candidate scores. Valid runs completed before an interruption remain in
`records`; an incomplete comparison never becomes a complete one on replay.

## What the scores mean

- **Seeded gap recall:** fraction of planted criterion-level gaps reported
  with a matching source quote. Invalid reports remain in its denominator.
- **False positives:** grounded findings on criteria labeled complete.
- **Unexpected:** findings on criteria not labeled as gaps or complete. These
  wait for adjudication; absence from the seed labels is not proof of error.
- **Ungrounded:** missing, invented or misattributed excerpts; never a hit.
- **Invalid:** malformed output or a missing behavior paraphrase.

These scores check output structure and evidence locations, not the semantic
truth of each paraphrase or question. A reviewer could quote the right criterion
and ask the wrong question. Human adjudication remains pending until a person
reads the saved replies and classifies disputed findings. Do not call this
automated correctness, use it as a release threshold, or infer a general
improvement from these public cases or one stochastic trial. The staged-handoff
pair covers evidence that needs a future task, incompatible boundary values and
temporary assertions that a later task must replace. Its complete control names
the evidence owner, conversion and preserved regression checks.

## Expanding the evaluation

Add independent cases for omitted recovery, incompatible requirements, unsafe
assumptions about a reference, architecture beyond budget and specs dependent
on a prior conversation. Include complete controls so verbosity and unnecessary
questions do not earn credit. Keep labels grounded in explicit task scope;
record adjudicator disagreements rather than declaring every extra question
wrong. Compare current Blueprint, the specialist protocol and a plain generalist
on identical inputs and explicit model versions, with repeated trials. Report
quality, human corrections, time and cost together, per case and aggregate.

For acceptance discrimination, introduce plausible wrong implementations (for
example success without durable state) and verify that the proposed checks
reject them. Until an implementation is executed, call this a design probe.
Use held-out cases stored outside candidate access for confirmation after
tuning; these committed smoke cases are public development cases, not a hidden
benchmark. Redact client material before turning real failures into fixtures.

Sources: [agent evaluations](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)
and [EGM](https://github.com/google/elephant-goldfish-model).

## Controlled design-to-handoff pilot

`python tooling/sessions/pilot_design_handoff.py --folder .blueprint-eval/pilot-01`
copies the runnable shop fixture into its own git root, runs its baseline tests,
then plans saved catalog filters from a bounded brief and a dated paraphrase of
Linear's official filter/view documentation. The author has only Read and
returns proposed Markdown as structured data. The host validates the complete
path allowlist before writing any documents, refusing existing files and paths
outside the plan, research and task-spec locations. Four fresh read-only sessions
review independent snapshots for comprehension, UX, architecture and readiness.
The author conversation and journal are excluded. Raw sessions, input hashes,
findings and explicit completion status are retained outside tracked files.
Initialization failures and baseline, agent or import timeouts retain an
incomplete result and available partial stdout/stderr. The retention directory
must be writable; if it cannot be created, the runner reports that and stops.

An optional `--playmaker PATH_TO_CLI` runs `board import` without `--write` to
check a draft handoff against that installed working copy. It starts no workers
and changes no Playmaker repository. The fixture git root must match before
import, preventing a parent repository from supplying the wrong relative paths.
The draft still needs resource ownership, gates and dependency reconciliation.

This is a controlled planning pilot on executable fixture code, not a production
deployment, implementation acceptance, live observation of Linear or a benchmark
of specialist superiority. A successful run records `reviewed`, with findings
awaiting source validation and resolution; it never turns findings into approval.

For one adjudicated revision, use a new `--folder` with paired
`--revise-from PREVIOUS_PROJECT` and `--feedback FEEDBACK.md`. The read-only
author receives previous docs and source-validated corrections. The host checks
that task paths and existing acceptance IDs survive. Reviewers receive only the
new artifacts and canonical inputs, excluding previous docs and feedback.
The runner does not automatically repeat rounds or approve unresolved findings.
