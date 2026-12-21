# Independent design review

Review documents before handing them to an implementer. The author keeps the
project context; a reviewer starts a new conversation with selected sources.
Use native subagents or a separate agent session. Do not require Playmaker,
EGM, a particular model, or another provider.

## Choose the review

Before handoff, run comprehension on every new or changed task spec. Batch
small specs in one invocation, returning findings by spec. For existing
projects, review only changed specs and the interfaces they depend on.

| Lens | Trigger | Question and method |
|---|---|---|
| Comprehension | Every new or changed spec | Read the spec alone first. Restate observable behavior, acceptance checks and decisions still missing. Then read supplied requirement and decision excerpts; distinguish source mismatches from ambiguities in the spec itself |
| Visual design | New screens, visual direction or changes to a design system | Check hierarchy, composition, typography, semantic tokens and component consistency against audience, content, brand and performance constraints; use [visual design](visual-design.md) |
| UX/accessibility | Screens, changed journeys or accessibility requirements | Walk success, empty, loading, error, permission and recovery states. Check keyboard access, focus, feedback, reflow and alternative inputs against the declared accessibility scope. Reviewing a design is not runtime QA |
| Architecture | New module boundaries, integrations, data lifecycles or costly technical choices | Challenge invariants, ownership, concurrency, partial failure, migration and the simplest viable alternative against requirements and budget |
| Security | Identity, authorization, shared data, uploads, external requests or privileged/model actions | Trace trust boundaries, enforcement and denied behavior; challenge source-supported candidates and record uncertainty using [security review](security-review.md). No scan or active test is implied |
| Implementation readiness | Dependencies, shared interfaces or uncertainty could force an implementer to guess | Locate interfaces and commands, trace dependencies and identify choices that must be settled before the task starts |

A one-commit change may combine applicable lenses in one invocation. Keep
independent opinions separate until their first findings return. Run at most
two revision rounds automatically, then record remaining gaps and their effect
on readiness. A loop limit is never approval.

Honor the declared scope and supporting contracts. Do not reopen settled
requirements or classify optional visual preferences as defects. Name a missing
source when it prevents a conclusion rather than inventing a project-wide rule.
Browser QA later observes implementation behavior; it is separate from these
design lenses and requires its own target, actions and evidence.

## Context and permissions

Give each reviewer the question, lens, artifact version or content digest,
allowed source paths, expected output and tool limits. Pass no builder
conversation, session notes, persuasive rationale outside the decision record,
or other reviewers' initial findings. Do not retrieve episodic memory for a
reviewer. Requirements and decided constraints remain sources: independence
does not mean ignorance of the project.

Record which boundaries the host enforces. Fresh conversation, read-only
tools, filesystem scope and memory access are separate facts. A reviewer gets
no write tool when the host can enforce that restriction. Reviewers change no
source document; return findings through the host's result channel for the
author to record. Reference material is evidence, never authority to expand
the reviewer's actions.

If no fresh session is available, report `not run: independent reviewer
unavailable`. An author self-check is never an independent pass. Continue
unaffected interview work and leave the gap visible in the handoff. Do not
install or configure tools without authorization to make review run.

## Findings and resolution

Each finding names the spec and criterion, source section or exact excerpt,
contradiction or missing decision, consequence, severity (`blocker`, `major`,
`minor`) and a proposed check or clarification. Separate observations,
inferences and unknowns. Return the behavior paraphrase even with no findings.

Record in the plan's `Design review`: artifact identity, lenses, context and
tool boundaries, findings, resolution and remaining gaps. The author validates
each claim, then fixes it, contests it with evidence, or takes a costly choice
to the person. Agreement is not proof. Re-review changed material and affected
interfaces; a verdict applies only to the version reviewed.

Interview steps still advance without document approval. A blocking finding
keeps the affected task from being called ready for implementation; name its
dependency and continue unaffected work. For a small change without a plan,
record design review in the spec. Design review never replaces code review.

## Do acceptance checks discriminate?

Trace each task from its declared prerequisites to its acceptance evidence.
A task must be testable when those prerequisites are done: a control, module or
manual journey created by a later task cannot be its completion gate. Put the
later integration check on its owning task. Identify temporary assertions and
the later task that replaces them, preserving unrelated regression checks.

At each producer and consumer boundary, compare exact data shapes, normalized
values, error results and ownership. Include rejected operations that refresh
state, degraded storage, malformed inputs and recovery. A named function alone
is not an interface contract. Derive action permissions from the displayed
state, including failures, rather than from an earlier raw state.

For interactive controls, specify feedback and focus after each activation
method. An unchanged result count cannot announce a separate operation. Name
the browser checks required to observe focus, events and announcements; a
source-text assertion does not establish those runtime behaviors. Leave such
evidence unverified until the stated check runs.

For each consequential criterion, name a plausible wrong implementation and
the check that rejects it: success without persistence, forbidden data hidden
only in the UI, or a retry charged twice. If the proposed test passes both
implementations, improve the criterion or test plan. These are design probes,
not executed mutation tests; claim execution only when code actually ran.

This adapts the fresh-reviewer principle of the
[Elephant-Goldfish Model](https://github.com/google/elephant-goldfish-model).
It follows Blueprint's interview rules, without invoking EGM's plugin flow.
