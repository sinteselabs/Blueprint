# AI features

<!-- Template. Write the document in the project's document language, headings
and labels included. Replace every {{placeholder}} and remove these comments.
This document exists when the product itself calls a model. It is not about the
agent that is building the project: it is about what the product does with a
model once it is running. -->

**Project:** {{PROJECT_NAME}} · **Version:** {{0.1}} · **Date:** {{YYYY-MM-DD}}

> **In short:** {{Up to five lines: what the model does in this product, and what happens when it gets it wrong.}}

## What the model does here

| Nº | What it does | For whom | What it costs per use |
|---|---|---|---|
| AI-01 | {{In one line}} | {{Kind of user}} | {{a call, a number of tokens, "not measured yet"}} |

## AI-01 · {{Name}}

**What it is given:** {{what goes to the model, and where it comes from. Say whether any of it is personal data.}}
**What is expected back:** {{the shape of the answer, and what the product does with it.}}
**Which model:** {{the model, and whether the choice is a decision in the record.}}
**What the person sees:** {{how it is shown that this came from a model, and what the person can do about it.}}
**Good enough when:** {{the examples it is checked against, with the answer expected for each, and how many must pass before it ships or a model or prompt changes.}} These examples are a row of the test plan, which names AI-01.

## When it gets it wrong

| What happens | What the product does |
|---|---|
| {{It invents something, it answers in the wrong shape, it refuses, it takes too long, it is unavailable, it follows instructions hidden in a text or file it was given}} | {{What the person sees, and what is saved}} |

The product never acts on an answer from a model as if it were certain. What is
costly to undo is confirmed by a person: {{which decisions those are here.}}

## Limits and cost

- **Per use:** {{what one use costs, and how it is measured.}}
- **What limits it:** {{how many calls, how big, how fast, who pays.}}
- **What is recorded:** {{what is kept of each call, and for how long. Never the person's data, unless the data classification says it may be.}}

## What is left out

- {{What the model deliberately does not do in this product, and why.}}

## Why this approach

{{For each feature, compare deterministic code, one model call, a workflow and
an autonomous agent as applicable. Choose the simplest approach that meets the
task. State the evidence and what would change the choice. Calling a model
does not itself justify an agent.}}

## Evaluation and changes

| Feature and criterion | Cases and expected outcome | Judge and limits | Release threshold |
|---|---|---|---|
| {{AI-01, criterion ID}} | {{Representative, difficult, adversarial and abstention cases; dataset origin and permission; versioned development and held-out sets}} | {{Deterministic checks first; rubric and human calibration for judgment; blind spots and false positives}} | {{Quality target, cost and latency limits; repeat count and how variation is reported}} |

{{Compare the current version and a simpler baseline on the same cases. Record
model, prompt, tool, retrieval and dataset versions. Keep held-out cases out of
tuning and candidate context. Review disputed evaluator judgments. A planned
evaluation is not a measured result. Specify what blocks rollout, who decides
and how to restore the last version.}}

## Context, memory and actions

<!-- Keep only applicable rows. Do not add tools or memory to a stateless
feature just to fill the template. -->

| Boundary | Contract |
|---|---|
| Context | {{Sources, freshness, retrieval limits, provenance and treatment of embedded instructions as untrusted data}} |
| Memory | {{What persists, purpose, user/tenant scope, correction, deletion and retention. "None" when stateless}} |
| Tools | {{Allowed actions, least permissions, side effects, retry/idempotency rules and actions needing confirmation}} |
| Uncertainty | {{When to answer, ask, abstain or hand over; what the person sees and how results are corrected}} |
| Runtime limits | {{Time, calls, cost and loop limits; behavior on quota, timeout, partial completion and unavailable dependencies}} |
