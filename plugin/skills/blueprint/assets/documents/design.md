# Design

<!-- Template. Write the document in the project's document language, headings
and labels included. Replace every {{placeholder}} and remove these comments.
This document exists when the project has screens. When the visual identity
is still to be decided, it records what was decided. When the person already
has one (a brand guide, a design file, a component library, tokens in the
code), it records where that lives and the rules a task must follow: fill
"What already exists" and keep, of the other sections, only what is not in
those sources. Never copy a source whole: point at it. -->

**Project:** {{PROJECT_NAME}} · **Version:** {{0.1}} · **Date:** {{YYYY-MM-DD}}

> **In short:** {{Up to five lines: how this should look and feel, and the one thing that must not be lost.}}

## What already exists

<!-- Only when the person already has a visual identity: drop this section
otherwise. One row per source. "Agent can read" says whether an agent working
in the repository can open it: a design file behind a login cannot, and what
a task needs from it is then written in the sections below. -->

| Source | Where it is | What it holds | Agent can read |
|---|---|---|---|
| {{Tokens}} | {{`src/styles/tokens.css`}} | {{Colours, type, spacing}} | {{Yes}} |
| {{Component library}} | {{A package name, or a folder}} | {{Buttons, fields, dialogs}} | {{Yes}} |
| {{Design file or brand guide}} | {{A link}} | {{Screens and logo}} | {{No: login needed}} |

**Rules for a task:** {{What must not be done: a colour or size written by hand instead of a token; a new component when the library has one. And who changes the sources.}}

**Precedence and versions:** {{Which source wins when rules disagree; owner and revision of each source. Register any generated design-system master and page overrides here. Reference its rules rather than copying them into another competing source.}}

## Product and visual direction

- **Audience and context:** {{Who uses it, their main task, content, devices and constraints.}}
- **Primary action and hierarchy:** {{What must be understood or done first on the main screen, and what can wait.}}
- **Direction and reason:** {{Composition, density, typography and imagery, with a reason tied to this product. Preserve an existing brand unless changing it was authorized.}}
- **Reference evidence:** {{Observed mechanisms to adopt or adapt; dated sources and what was not inspected. A reference's style or generated recommendation is a proposal, not a requirement.}}

## What it should feel like

- {{Three words at most, chosen by the person, and one line each on what they mean here.}}

## Colours

| Where it is used | Colour | Reads well on |
|---|---|---|
| {{Text, background, the main button, a warning}} | {{#RRGGBB}} | {{what it sits on}} |

Dark text on a light background, or the other way round, with enough contrast
to be read outdoors on a telephone: {{say which pair was checked, and how.}}

## Type

| Where | Font | Size |
|---|---|---|
| {{Titles, body, small print}} | {{name, and where it comes from}} | {{in pixels or points}} |

## Spacing and size

- {{The unit that repeats, the width of a column, how big a tappable thing is.}}

## What is reused

| Piece | Where it appears | What it looks like |
|---|---|---|
| {{Button, card, field}} | {{which screens}} | {{in one line}} |

## Tokens and component contracts

| Semantic role or component | Canonical source | Variants and states | Interaction contract |
|---|---|---|---|
| {{Primary action / field / dialog}} | {{Existing token or component; planned location when absent}} | {{Default, hover, focus, disabled, loading, invalid where reachable}} | {{Semantic element, keyboard behavior, accessible name, focus entry/exit and feedback}} |

{{Keep values in the canonical token system. Name missing roles and the task
that adds them; do not introduce a parallel theme. Record font/image/icon
provenance, license, loading and fallback requirements.}}

## Responsive behavior and content

| Screen or component | Narrow layout | Wider layout | Content and input constraints |
|---|---|---|---|
| {{Name}} | {{Minimum supported width; wrapping, navigation and overflow}} | {{What changes and why}} | {{Long/localized text, zoom, RTL when required, pointer/touch/keyboard}} |

**Themes:** {{Supported modes and who chooses them; contrast and focus in each.}}
**Motion:** {{Purpose, interruption behavior and reduced-motion alternative. "None" when unnecessary.}}
**Performance:** {{Requirement-linked budgets for assets, fonts and layout stability; the task and measurement that check them.}}

## Verification contract

**Accessibility scope:** {{Standard edition/level, journeys and states in scope. Automated scans alone do not establish conformance.}}

| Criterion or design rule | Evidence that can observe it | Owner and prerequisites | Result and limits |
|---|---|---|---|
| {{AC ID or rule}} | {{Design artifact inspection / automated runtime / manual keyboard or screen-reader check / visual check at named widths and themes}} | {{Task that creates what the check needs; source revision}} | {{Planned / passed / failed / not run; evidence location and untested coverage}} |

{{Keep visual review, UX/accessibility review and browser QA distinct. No
rendered screenshot alone establishes event wiring, focus, storage behavior or
accessibility conformance. A planned check is not executed evidence.}}

## What was decided and what was not

- **Decided:** {{what is settled, and which decision in the record it is.}}
- **Not decided:** {{what is still open, and who it depends on.}}
