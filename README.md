<div align="center">

# 🧭 Blueprint

> **From plain words to a repository ready for agentic development.**

You describe the project you want. Blueprint interviews you, researches the
choices, writes the requirements and reviews the specifications before handing
them to a coding agent. The repository carries the rules, task contracts,
acceptance checks and context the next session needs.

[![npm](https://img.shields.io/npm/v/blueprintlabs?label=blueprintlabs)](https://www.npmjs.com/package/blueprintlabs)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A522-brightgreen)](package.json)
[![Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-blue)](https://agentskills.io)

</div>

---

## Why Blueprint

A coding agent will build whatever you ask, immediately, from whatever you said.
That is the problem. The code arrives fast and faithful to a sentence, not to
the project you had in mind — and three weeks later nobody can say why it was
built that way.

What is usually missing is not the code. It is everything before it:

- **The questions nobody asked.** What is out of scope, what happens when it
  fails, whether there is personal data, who pays for what. An agent guesses
  these, silently, and the guesses become architecture.
- **The research.** Picking a stack, a host or a database from what sounds
  likely rather than from what was read today.
- **The reason.** A decision with no reason attached is a decision you cannot
  revisit, only reverse.
- **The handover.** A new session, a new machine, a different agent: the context
  is gone and you explain the project again.

Blueprint connects those steps through the agent you already use:

- **It asks one block of questions at a time** and never invents what you did
  not say.
- **It researches while you answer** — similar tools, stack, known limits — and
  every recommendation names its sources and their date.
- **A decision that is costly to undo is always yours.** The agent brings
  options and one recommendation, and waits.
- **It writes the documents** in your language: requirements, research,
  architecture, the decisions with their reasons, a plan with one spec per task,
  and the others your kind of project asks for.
- **It keeps the reason reachable from the code.** A requirement's id goes in
  the code that serves it, so three weeks later "why is this line like this?"
  is a question you ask and get answered in seconds, instead of a document you
  have to read.
- **It leaves the repository ready**, so the next session — any session, any
  agent — opens the folder and knows what to do.
- **It reviews the design before implementation.** Fresh reviewers check new
  specs for missing decisions, with UX, architecture and readiness lenses when
  relevant. A review that could not run stays visible as unreviewed.
- **It investigates product references.** Observations, inferred mechanisms
  and unknowns stay separate; optional REA tools support artifact and runtime
  questions. Findings become requirements only when they fit your project.
- **It makes handoffs explicit.** Each task carries stable acceptance IDs,
  interface shapes, failure behavior, source versions and the evidence to
  return. A task's checks must be possible with its declared prerequisites.
- **It plans AI behavior and its evaluation together.** Model features name
  their baselines, test cases, judges, cost and latency limits, context and
  action boundaries, rollout conditions and rollback.
- **Nothing is mandatory but files.** No server, no account, no model of ours.
  You choose the coding agent and any connected services.

## Before the first implementation task

Blueprint reviews new or changed task specs before handoff. The author keeps
the project context; reviewers start fresh with selected sources, without the
builder conversation or episodic memory. The host supplies the sessions and
enforces whatever tool and filesystem boundaries it supports.

| Review lens | What it checks | When |
|---|---|---|
| Comprehension | Restates the behavior, finds contradictions and missing decisions, then compares supporting requirements | Every new or changed spec |
| Visual design | Hierarchy, typography, composition, tokens and consistency with brand and content | New screens or changes to the visual system |
| UX/accessibility | Success, loading, empty, error and recovery states; keyboard access, focus, feedback and alternative inputs | Screens and changed journeys |
| Architecture | Module boundaries, ownership, data lifecycle, concurrency and partial failure against scope and budget | Architectural choices and integrations |
| Security | Trust boundaries, server-side authorization, protected data, denied behavior and evidence limits | Identity, shared data, external inputs or privileged actions |
| Implementation readiness | Prerequisites, shared contracts, commands and evidence available at each task's phase | Dependencies or uncertainty could force a guess |

Each finding needs a source, consequence and proposed check. The author
validates it and records its resolution. Reviews stop after at most two
automatic revision rounds; unresolved findings remain visible. If a fresh
reviewer is unavailable, the review is marked not run.

For each consequential acceptance criterion, the spec names a plausible wrong
implementation and a check that rejects it. A save that reports success without
persistence should fail that check. A task cannot depend on a manual journey
whose controls are created by a later task. Producer and consumer contracts
must agree on values, normalization and errors.

The handoff includes a small context packet: source sections and versions,
acceptance IDs, invariants, allowed scope, dependencies and expected evidence.
It references the canonical documents rather than copying the whole project
history. A finished document and a task ready for implementation are recorded
separately. Design review precedes code review; browser behavior remains
unverified until the required browser checks run.

## Works with any agent

Blueprint is Markdown. The method lives in eight folders in the open
[Agent Skills](https://agentskills.io) format, which is a filename convention
and plain text — no SDK, no API, no model of its own. Any coding agent that
reads skills can run it, whatever LLM is behind it.

| Where | How it gets there | State |
|---|---|---|
| **Claude Code** | Plugin, claude.ai, the skills folder, or the CLI | **Best supported.** Where it is developed, and measured end to end in real sessions |
| **Codex** | The skills folder or the CLI | **Measured** in real sessions: it finds the entry skill on its own, says which step the conversation is in, and continues a project started elsewhere |
| **Antigravity CLI** (`gemini`) | Its own installer, the skills folder, or the CLI | **Measured**, except a model turn: it discovers every skill and reads the entry file |
| **Any other agent that reads skills** | The skills folder, or its own installer | Should work, and is not measured. The format is the same for everyone |
| **An agent with no skills at all** | — | The prepared repository still works. `AGENTS.md`, the documents and the plan are plain Markdown that anything can read |

Windows, macOS and Linux, tested on all three with Node 22 and 24.

## How it works

```
         YOU                              what you say, in your own words
          │
          v
    YOUR CODING AGENT  ◄──────  the eight Blueprint skills
          │
          │  one block of questions at a time, research in between
          v
   ┌──────────────────────────────────────────────────────┐
   │  docs/            requirements, research, decisions, │
   │                   architecture, the plan, the specs  │
   │  .blueprint/      where the project is, the journal  │
   │  AGENTS.md        the rules, for the next session    │
   └──────────────────────────────────────────────────────┘
          │
          v
    SPEC REVIEW     fresh context, findings, readiness
          │
          v
    TASK HANDOFF    contracts, source versions, acceptance evidence
          │
          v
    DEVELOPMENT     implementation, tests, independent code review
```

The state of the interview lives in a file, so it stops and resumes — tomorrow,
on another machine, with another agent — without asking you anything twice.

## Four starting points

You say what you want, in your own words. There is one way in, and the agent
works out where you are from the state of the folder.

| You have | You say | What it does |
|---|---|---|
| Only an idea | *"I want to start a new project"* | Interviews, researches, writes the documents, prepares the repository |
| A project that went through Blueprint and stopped | *"let's carry on"* | Reads what exists and resumes from the question it stopped on |
| A project that exists, and something to add | *"I want to add payments"* | Reads the code first, then specifies only the change |
| A project that exists, to reorganise inside | *"this file does too much"* | Documents what is there, writes what must keep working, then the change |

A small change stays in one task spec instead of producing the full document set.

You can also ask *"review this specification before implementation"* without
starting a new interview or creating project state.

## Quick start

Pick one. All four give you the same eight skills.

### 1. Claude Code, from the terminal

```bash
claude plugin marketplace add sinteselabs/Blueprint
claude plugin install sintese-blueprint@sinteselabs
```

From inside a session, the same two with a slash: `/plugin marketplace add
sinteselabs/Blueprint`, then `/plugin install sintese-blueprint@sinteselabs`. The skills
work in every project you open, and nothing is written into your projects.

### 2. claude.ai, the desktop app and Cowork

Open **[Customize → Plugins](https://claude.ai/customize/plugins)**, then
**Add → Add marketplace**, and paste:

```
sinteselabs/Blueprint
```

Installed this way it is saved to your account, so it also turns up in Cowork
and in Claude Code the next time you start a session signed in to the same
account. (There is no link that installs it in one click — pasting the
`owner/repo` above into that dialog is the short path.)

### 3. Your agent's own skills installer

Because the folder follows the format, the installers do the copying:

```bash
# any agent, via the generic installer
npx skills add https://github.com/sinteselabs/Blueprint

# Antigravity CLI
gemini skills install https://github.com/sinteselabs/Blueprint --scope workspace
```

On Windows, that last one clones and then fails clearing its own temporary
folder (`EBUSY`), which is a bug in the installer. Clone the repository and give
it the path instead: `gemini skills install ./Blueprint/plugin/skills --scope
workspace`.

### 4. The CLI, in one project folder

Node 22 or newer, no dependencies to install:

```bash
npx blueprintlabs init
```

It copies the skills where each agent reads them, writes the Blueprint block of
`AGENTS.md`, points `CLAUDE.md` and `GEMINI.md` at it so an agent that reads
only its own file gets the same rules, and records what it installed and in
which version. It never overwrites a file that is already there, and
`--dry-run` shows what it would do without writing.

```bash
npx blueprintlabs check     # is the project whole? only reads
npx blueprintlabs update    # bring the new version, showing what changes first
```

And four that answer from the code, so understanding never costs you a document:

```bash
npx blueprintlabs why src/cancel.js:42   # what is this line there for?
npx blueprintlabs trace FR-01            # where does this requirement live?
npx blueprintlabs map                    # what did we promise that nothing implements?
npx blueprintlabs budget                 # is this delivery small enough to review?
```

They only read, and `--json` gives an agent the same answer.

`update` touches only Blueprint's own files, and only the ones you have not
edited. A file of Blueprint that you changed is kept, with the new version
written beside it. Your documents, your state and your journal are never
touched.

In a project prepared before 0.3.0, `check` reports that there is no code
roadmap. Run the `blueprint-setup` skill again and it writes one.

A project prepared before 0.4.0 passes `check` as before, and its `AGENTS.md`
block has no commands, no list of the decisions not to go against and no rule
on tests. Run the `blueprint-setup` skill again to rewrite the block.

A project prepared before 0.5.0 also passes `check`: its state has no `wiki`,
which reads as none. Its `AGENTS.md` block still lets the agent that built a
task mark it done. Run the `blueprint-setup` skill again to rewrite the block
with the review, and to be offered lore and Index Memory.

For a project prepared before 0.6.0, update the installed skills and run
`blueprint-setup` again to refresh the repository instructions. Ask Blueprint
to review the specs you are about to implement. Existing specs without a design
review are unverified; updating the skills does not approve or rewrite them.

Then open your coding agent in the folder and say what you want to do.

## What you get

Seven documents in every project, and the rest only when your project asks for
them — screens, stored data, personal data, an interface used by command or by
code, a product that calls a model.

| Always | When the project calls for it |
|---|---|
| System description | Use cases and flows |
| Requirements | Data model |
| Research, with dated sources | Data classification |
| Architecture | Wireframes, design |
| Decisions, each with its reason | Interface contract |
| The plan, one spec per task | AI features of the product |
| A roadmap of the code, so an agent reads only the area of its task | Test plan, playbooks per role |

For screens, the design contract covers audience and visual direction, canonical
tokens, component states, responsive layouts, themes, motion, asset provenance
and accessibility scope. Each consequential rule names the evidence that can
observe it. Visual review and UX/accessibility review precede implementation;
browser QA later verifies the working journey.

For trust boundaries, the architecture names actors, protected resources,
enforcement points, denied behavior and negative checks. Security review
distinguishes design concerns, source-supported findings, runtime observations
and untested paths. An optional scanner is never a security guarantee.

Task specs include stable acceptance IDs, false-success probes, evidence
prerequisites and implementation context. Design review findings and readiness
live in the plan, or in the spec for a small change.

When the product itself calls a model, the AI features document compares
deterministic code, a single model call, a workflow and an autonomous agent as
applicable. It specifies versioned development and held-out cases, evaluator
limits and human calibration, cost and latency targets, rollout and rollback.
Context provenance, memory retention, permitted actions, retries, uncertainty
and runtime limits are part of the contract.

Every task the agent finishes ends with how to test it — what you run or open,
and what you should see — and with where to look first in what changed, hardest
part first. Whoever builds a task does not review it: a reviewer started in a
new session, with no access to how the task was built, checks it against its
spec and runs tests of its own, and only after its approval is the task marked
done. A task is done when its own list and the plan's shared definition of done
both hold, and a change to behaviour comes with its tests. What the
architecture says must hold — a response time, what happens when a payment
service does not answer, the examples a model feature is checked against — gets
a row in the test plan and the task that builds it, and `check` reports a target
that no row covers.

When several agents work at once, or one works while nobody watches, the
repository gets the rules for it: one worktree and one branch per agent, each
agent saying what it takes before it starts, and a costly decision taken during
an unattended run recorded as provisional, for you to confirm or reverse.

And you are not expected to read those documents to understand the code. Each
requirement has an id, and the id goes in the code that serves it — in a
comment, or in the name of a test. `blueprint why src/cancel.js:42` then says
what that line is for, what the requirement asks and which decision it depended
on. `blueprint map` answers the other direction: what was promised that nothing
implements yet, and which ids in the code no document explains.

## The eight skills

| Skill | What it does |
|---|---|
| `blueprint` | Finds the starting point, conducts the interview and reviews specifications before implementation |
| `blueprint-research` | Decision research and focused product investigations, with dated evidence, inferences, unknowns and recommendations |
| `blueprint-decide` | Decisions that are costly to undo: options, a recommendation, and your answer |
| `blueprint-survey` | Reads an existing project before asking anything |
| `blueprint-record` | The project's state and journal, and what it learns about how you work |
| `blueprint-status` | "Where are we?", answered from the files, and the project check |
| `blueprint-setup` | Prepares the repository: the entry file with its commands and rules, the journal, a roadmap of the code, the playbooks, the rules for several agents |
| `blueprint-explain` | Answers why a line of code is the way it is, from the code: the review brief, the tour |

## What stays yours

- **Blueprint has no server or telemetry.** Your coding agent's model provider
  and any enabled research, memory or document services follow their own data
  policies and the permissions you give them.
- **The plugin contains instructions and templates.** It has no scripts, hooks
  or servers. The CLI's `init` and `update` commands write installation files;
  `check`, `why`, `trace`, `map` and `budget` only read.
- **Keys never reach a file of the project,** and never the journal.
- **Outside the project folder,** the agent reads only with your permission, and
  only folder names and Blueprint's own state.

**`tooling/` belongs to this repository, outside the plugin root.** It contains
repository checks, real agent-session tests and specification evaluation
experiments. It is excluded from the npm package and the plugin never loads
it. Live session tests use the installed agent account and can access the
network; offline checks need no model.

## Design influences and evidence

These sources inform specific parts of Blueprint:

| Source | What Blueprint takes from it |
|---|---|
| [Elephant-Goldfish Model](https://github.com/google/elephant-goldfish-model) | The author retains context while fresh reviewers challenge the specification. Blueprint adapts this principle within its interview and handoff process |
| [Antigravity verification workflows](https://antigravity.google/docs/learn/verification-and-guardrails/) | Bounded specialist work and explicit verification evidence. Blueprint specifies review lenses and records which checks ran; the host provides subagents and browser tools |
| [REA](https://github.com/morluto/rea) | Optional artifact and runtime investigation for product-reference questions that documentation and source cannot answer. Availability and coverage must be checked before claiming inspection |
| [Anthropic's agent evaluation guidance](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) | Explicit cases, grading limits and retained execution evidence. Blueprint's own experiments compare reviews against a generalist baseline |
| [Agent Skills](https://agentskills.io) | Portable instructions, references and templates that coding agents can read |
| [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Optional design recommendations and token guidance, checked against the existing brand, stack and canonical design sources |
| [Agentic Awesome Skills](https://github.com/sickn33/agentic-awesome-skills) | Discovery of selected specialists, after checking each skill's source, license, capabilities and scope |
| [OpenHack](https://github.com/openhackai/OpenHack) | Evidence-based security review and independent challenge of candidate findings; optional external implementation analysis |

EGM and Antigravity are not required dependencies. REA is optional. Blueprint
provides the planning and review method; execution sessions, scheduling and
runtime permissions belong to the host or orchestrator you use.

UI/UX Pro Max, catalog skills and OpenHack are also optional external
companions. Blueprint does not bundle their scripts, datasets or runtimes and
does not install them during setup. Its guides register chosen capabilities,
design-source precedence and task-scoped evidence. Source analysis and active
testing have separate authorization boundaries.

The repository's [evaluation tooling](tooling/evals/README.md) retains prompts,
source hashes, model identifiers when reported, replies, time and cost.
Unavailable sessions stay incomplete. Public development cases test specific
gaps and complete controls; matching a source quote is not proof that a
reviewer's judgment is correct. These experiments do not establish general
specialist superiority. A controlled pilot exercises planning, fresh review
and draft handoff separately from implementation and browser QA.

## Optional, never required

Everything mandatory works with Markdown files alone (that is a requirement, not
a fallback). These make it nicer.

Blueprint asks everyone for two connectors, after checking whether you already
have them, and uses them when you do:

- **[lore](https://lorememory.ai)** keeps the project's memory across sessions
  and agents: what each session did, what it learned, and who is working on
  what. One installer connects every coding agent on the machine.
- **[Index Memory](https://indexmem.app)** keeps the documents as a wiki: a
  Documents Hub with one page per document, copied from the files whenever they
  change, for people who read them outside the repository.

Say no and the project keeps its memory in files, as before. The others are
offered only when they are worth it for your project:

- **Memory across projects** — a folder of your own outside the projects, created
  only if you say yes.
- **Observability** — the project's journal, written in files, or
  [Langfuse](https://langfuse.com). Which one to pick, and when it is not worth
  it at all, is in
  [the observability page](plugin/skills/blueprint-setup/references/observability.md).
- **Notion** — the documents and the tasks go there instead of into files.

## Documentation

| For | Where |
|---|---|
| How the method works, step by step | Each skill's `SKILL.md` under [`plugin/skills/`](plugin/skills/) |
| What the project check verifies | [`plugin/skills/blueprint-status/references/check-list.md`](plugin/skills/blueprint-status/references/check-list.md) |
| The state file's format | [`plugin/skills/blueprint-record/references/state-format.md`](plugin/skills/blueprint-record/references/state-format.md) |
| The anchor convention: a requirement's id in the code | [`plugin/skills/blueprint-explain/references/anchors.md`](plugin/skills/blueprint-explain/references/anchors.md) |
| Independent specification reviews and readiness | [`plugin/skills/blueprint/references/design-review.md`](plugin/skills/blueprint/references/design-review.md) |
| Task and reviewer context packets | [`plugin/skills/blueprint/assets/documents/context-packet.md`](plugin/skills/blueprint/assets/documents/context-packet.md) |
| Visual direction, interaction and design-system contracts | [`plugin/skills/blueprint/references/visual-design.md`](plugin/skills/blueprint/references/visual-design.md) |
| Security design review and assessment boundaries | [`plugin/skills/blueprint/references/security-review.md`](plugin/skills/blueprint/references/security-review.md) |
| Optional specialist setup and capability checks | [`plugin/skills/blueprint-setup/references/optional-specialists.md`](plugin/skills/blueprint-setup/references/optional-specialists.md) |
| Researching a visual direction with optional design intelligence | [`plugin/skills/blueprint-research/references/design-intelligence.md`](plugin/skills/blueprint-research/references/design-intelligence.md) |
| Investigating a product reference | [`plugin/skills/blueprint-research/references/reference-investigation.md`](plugin/skills/blueprint-research/references/reference-investigation.md) |
| Evaluations and the controlled handoff pilot | [`tooling/evals/README.md`](tooling/evals/README.md) |
| Observability: when a tool is worth it | [`plugin/skills/blueprint-setup/references/observability.md`](plugin/skills/blueprint-setup/references/observability.md) |
| Working on Blueprint itself | [`AGENTS.md`](AGENTS.md) |
| This repository's own tooling and checks | [`tooling/README.md`](tooling/README.md) |

## Contributing

Issues and pull requests are welcome. Before opening one, two things worth
knowing: every file in this repository is written in English, and a change has
to pass the checks in [`AGENTS.md`](AGENTS.md) — seven Python checks, the CLI's
tests on three operating systems, and the plugin validator.

The most useful thing you can send is a real run that went wrong: what you
asked, what the agent did, and what you expected instead.

## License

[MIT](LICENSE). Use it freely.

The license asks one thing: copies of Blueprint's files keep its copyright and
permission notice. Your project's own license is yours to choose.
