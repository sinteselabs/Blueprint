# Screens

<!-- Template. Write the document in the project's document language, headings
and labels included. Replace every {{placeholder}} and remove these comments.
One section per main screen. The sketch is plain text inside a code block: it
says what is on the screen and in what order, not how it looks. How it looks is
the design document. -->

**Project:** {{PROJECT_NAME}} · **Version:** {{0.1}} · **Date:** {{YYYY-MM-DD}}

> **In short:** {{Up to five lines: which screens the first version has, and on what people open them.}}

## The screens

| Screen | Who sees it | What they do there | Journey |
|---|---|---|---|
| {{Name}} | {{Kind of user}} | {{In one line}} | {{UC-01}} |

**Opened on:** {{a telephone, a computer, both. The narrowest width that has to work, and what changes on a wider one: columns side by side, a menu that stops being hidden.}}
**Accessibility:** {{the level from the requirements, by its NFR number, and what it asks of these screens: every action reachable by keyboard, a name for every image and button a screen reader reads out.}}

## {{Name of the screen}}

```
{{A sketch in plain text: what is on the screen, top to bottom, in the order
people read it. Mark what can be tapped or typed.}}
```

| What is on it | What it does |
|---|---|
| {{Field or button}} | {{What happens when it is used, and where it goes next}} |

**While it loads:** {{what the person sees, and whether they can already act.}}
**When there is nothing to show:** {{what the person sees instead of an empty screen.}}
**When something is wrong:** {{what the person sees, and what they can do about it.}}
**When they may not see it,** when not everyone may: {{what someone without the right sees instead.}}
**Without a connection,** when it has to work offline or on a weak one: {{what still works, and what happens to what they did once it is back.}}

### Interaction and recovery

| Reachable state and trigger | Available actions and retained input | Focus and feedback | Acceptance evidence |
|---|---|---|---|
| {{Loading, validation, success, failure or denied access}} | {{What stays usable and what is preserved or discarded}} | {{Destination after each activation method; visible message and announcement}} | {{Criterion ID, owning task and check; planned until run}} |

**Layout variations:** {{Content order and navigation at supported widths,
long/localized content and zoom; RTL when required. Refer to the design source
for tokens and styling instead of copying them here.}}

## How people move between the screens

```
{{A plain-text diagram: screen -> what the person did -> screen.}}
```

## What is left out

- {{A screen that was named and is not in the first version, and why.}}
