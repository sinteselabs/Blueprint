# Playbook: {{ROLE}}

<!-- Template. Write the document in the project's document language, headings
and labels included. One file per role, only when more than one person develops.
Replace every {{placeholder}} and remove these comments. -->

> **In short:** {{Up to three lines: what this role is responsible for in this project, and what it hands to whom.}}

## What this role does

- {{One line per responsibility, taken from the plan.}}

## The tasks that are this role's

| Task | Spec |
|---|---|
| {{01-01 Task name}} | {{specs/01-01-task-name.md}} |

## Before starting a task

1. Read `.blueprint/state.md` and the task's spec.
2. Read the rows of {{docs/code-roadmap.md}} for the areas this role works in, and only those.
3. {{What else this role has to know first: a document, a convention, an access.}}

## When the task is done

1. Write the result in the spec's "How to test", set its situation to in
   review, and say it to whoever asked. Never review your own task, and never
   set it to done yourself: a reviewer that did not build it approves it first.
2. Correct, in the same delivery, any document the task made untrue, and say
   which.
3. Record the session in `.blueprint/journal/sessions/`.
4. {{What is handed over, to which role, and how they are told.}}

## What this role does not decide

- {{What belongs to another role or to the person: a decision that is costly to undo, what changes the plan.}}
