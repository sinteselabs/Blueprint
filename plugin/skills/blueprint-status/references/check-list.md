# The project check, by reading

What to verify in a Blueprint project. Each item is something that can be
looked at, and each problem is reported with how to fix it. Nothing is changed.

**`blueprint check` does all of this.** Run it, and this list is what it goes
through. Read the list yourself only when there is no Node on the machine or the
command cannot run, and then say that you checked by
reading.

Two items no command can settle, which it reports as skipped: whether a memory,
observability or wiki tool is answering, and whether two documents with different names
serve the same purpose. Those are for you to look at.

Report the result as one line per problem. When there is none, one line says so.

## The state file

1. **It can be read.** `.blueprint/state.md` opens with a header between two
   `---` lines and has its ten sections: Project kind, Criteria the person
   declared, Steps, Documents, Main questions, Refinement questions left for
   later, Answers, Decisions, Open points, Next question.
2. **The counts agree.** For each step, the count in the `Steps` table, written
   like `2 of 4`, equals the ticked and total questions under that step in
   `Main questions`.
3. **The situations agree with the counts.** A step that is `not-started` has
   no question answered. One that is `open` has at least one unanswered. One
   that is `advanced` or `closed` has all of them answered.
4. **No template placeholder is left:** no `{{...}}` anywhere in the file.

## The documents

5. **Every document marked `ready` exists** at the place the state gives in
   `Where`. A ready document that is missing is a problem: either it was never
   written, or it was moved. Do not look for it outside the project folder: the
   person says where it went.
6. **No ready document carries a leftover of its template:** no `{{...}}` and
   no template comment.
7. **Links between documents lead somewhere.** A relative link in a document
   points at a file that exists.
8. **The plan's tasks have their specs.** Each task in the plan names a spec
   file, and the file exists.

## The decisions

9. **Every decision listed in the state is in the decisions record,** under the
   same number. A decision the state calls `open` is `open` there too.

## The test plan

Only when the architecture is closed: the test plan is written after it.

23. **Every quality target, failure case and AI feature has a row in the test
    plan.** Each `Q-01` and `F-01` that opens a row of the architecture, and each
    `AI-01` that opens a row of the AI features, is named by a `T-NNN` row of the
    test plan. With none of them, nothing is looked for.
24. **Every test-plan row that comes from one of them names a task of the
    plan,** only when the plan is closed. The Task column, the fifth of the
    template's seven, holds a task number the plan's spec files carry, such as
    `01-03`. A row from a decision may have `-`. A test plan whose table does
    not have the seven columns is reported as skipped, not guessed.

## The journal and the tools

10. **When `memory` or `observability` is `journal`,** the folder
    `.blueprint/journal/` exists and has at least one session record, unless
    the project was created in this very session.
11. **When one of them names a tool,** say which tool, and whether you could
    see that it answers. If you have no way to check it, say that it was not
    checked. Do not report it as working. The same holds for `wiki` when it
    names a Documents Hub: `index-memory` and its id. `none`, or no `wiki` at
    all, means the project has no hub; any other value is a problem.

## The prepared repository

Only when the plan is closed. Before that, none of this is missing: it is not
written yet.

14. **The entry file has the Blueprint block.** `AGENTS.md` at the project root,
    with `<!-- blueprint:start -->` and `<!-- blueprint:end -->`. Without it, an
    agent that opens the project does not know its rules: the fix is the
    `blueprint-setup` skill.
15. **What the block names exists:** the documents folder, the plan, the state
    file and the journal, at the paths the block gives.
16. **`CLAUDE.md` and `GEMINI.md` name `AGENTS.md`,** so an agent that reads
    only its own file reads the same rules. Claude Code reads `CLAUDE.md` first;
    the Antigravity CLI reads `GEMINI.md` and does not read `AGENTS.md`.
17. **A playbook per role,** only when the state's `developers` is more than 1.
18. **A code roadmap,** `code-roadmap.md` in the documents folder, in every
    project. Without it an agent reads the codebase to find where to work. It has
    no `{{...}}` left, and every path in its tables exists, except the rows
    between the two planned marks, which describe code not written yet.

## The code and the documents

Only when the documents number things and the code carries at least one anchor.
A project with no anchor yet is not failing: it is the normal state of code that
came before. An anchor is an identifier in the code -- a comment or a test name --
and prose and installed tool folders are not read as anchors.

19. **No anchor in the code names an id the documents do not have.** An `FR-99`
    in the code that no document says is a broken trail: either a document lost
    the requirement, or the anchor is wrong. Do not guess which; ask.
20. **Every task spec comes from an id the documents have.** A spec whose "comes
    from" names an identifier no document declares points nowhere.
21. **A task whose done-when list is complete is anchored in the code.** Every
    box ticked and no code carrying the id it comes from means one of two things:
    the code lost it, or the task is not done. The ticked box is a claim; the
    anchor is the evidence.
22. **Nothing in the code or in an open task still serves a replaced
    decision.** A decision the state calls `replaced` whose id is still in the
    code, or in a spec whose done-when list is not complete, means that what was
    built on it has not moved yet. A spec that also names a later decision still
    in force is the task that moves it, and is not reported. Checked only when
    the state has a replaced decision.

## Nothing twice

12. **One state file.** No second `.blueprint/state.md` in a folder inside the
    project.
13. **One of each document.** No two files with the same purpose, such as two
    requirements documents under different names.

## What the check does not see

A check that passes says only that these items hold. Say what it cannot tell
when the person asks whether the project is in order:

- **Whether a document still says what the code does.** The check follows
  paths, links and ids. A requirement whose behaviour changed, a flow the
  architecture describes and the code no longer has, a field the data model
  lists and nobody stores: none of these is seen. The `blueprint-survey` skill
  compares a document with the code, for the parts it checks.
- **A requirement that nothing implements.** It is not a problem: it may not be
  built yet. `blueprint map` lists them.
- **Work that happened after the state was saved.** Commits newer than the
  state's `updated` are a sign the state is behind, which the `blueprint`
  skill handles when the project is continued.
- **Whether a test passes.** The check does not run the project, and a row of
  the test plan marked done is a claim.
- **The accessibility level, and whether a test-plan row tests what it says.**
  An accessibility level is one non-functional requirement among others, told
  apart only by its words, which are in the person's language; so its row in
  the test plan is not looked for. Nor is whether a row's level fits what it
  checks, or whether the spec's Tests line names the same rows as the test
  plan's Task column.
