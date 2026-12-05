# When more than one agent works

This page is for you, the agent preparing the repository. It says when the
entry file gets the section for parallel and unattended work, what goes in it,
and why each rule is there, so you can answer the person when they ask.

Two agents writing in the same folder at the same time produce half-applied
edits, a `git status` that mixes unrelated changes, and commits that carry
another agent's unfinished work. The rules below prevent that. One agent
working alone, one task after another, needs none of them.

## When the section is written

Write it when either holds:

- more than one agent will write to the repository at the same time: the
  state's `developers` is more than 1, or the person runs several agents at
  once;
- the person will let an agent work without watching, such as overnight.

The state says how many people develop, not how many agents. When it does not
settle the question, ask once, in one line, with the reason: "Will agents work
on this project at the same time, or without you watching? If so, the entry
file gets the rules that keep them from overwriting each other." A no, or no
answer, means the section is left out.

## One agent, one worktree, one branch

- **Every agent that writes gets its own worktree and its own branch,** made
  from the up-to-date main branch, never from another agent's branch: that would
  tie two tasks that were meant to be independent. An agent that only reads,
  such as a search, needs no worktree. A reviewer runs its tests on the branch
  it reviews, in a worktree of its own, and commits nothing there.
- **Tasks that share a file, a migration or an order are not parallel.** They
  are done one after another, in the plan's order.
- **The worktrees live outside the project folder, or in a folder that git
  ignores.** If the project keeps them inside and its `.gitignore` does not name
  that folder, add the line and say so.
- **Each agent commits only on its own branch,** and never works in the main
  checkout or another agent's worktree.

## What a worktree does not isolate

A worktree isolates the tracked files and the branch. Everything outside git is
shared, or missing:

| Shared | What goes wrong | What to do |
|---|---|---|
| `.env` and local secrets | Not tracked, so a new worktree does not have them | Copy them into each worktree when it is made. Never commit them |
| Installed dependencies (`node_modules`, `.venv`) | Not copied into a new worktree | Install them in each worktree, or share a cache on purpose |
| Ports of the running app and of a local database | Two agents bind the same port | A different port per agent, or only one agent runs the app |
| Local database and migrations | Two migrations at once corrupt it, and two branches take the same migration number | One database per worktree, or one migration task at a time. The migration number is declared before the file is written |
| `.blueprint/state.md`, the decisions record and the test plan | Each worktree has its own copy, and two agents take the same `D-` or `T-` number | Only the coordinator writes them, in the main checkout |
| Deploys and remote records (a tracker, a hosting dashboard) | Two agents change the same thing | The coordinator does it, one at a time |

If two tasks need the same item of this table and it cannot be split, they are
not independent: do them one after another.

## Declaring the work

Before an agent starts, it claims what it is taking: the task, the files or
areas it touches, the numbers it reserves (a migration number, a `D-` or `T-`
number). It reads the other open claims first and, on an overlap, waits or takes
another task. It releases its claim every time it stops. A claim nobody updated
for two hours is reported to the person or the coordinator as possibly stale,
never taken over. Where the claim goes depends on where the agents run:

- **On one machine:** the session record, opened at the start in the main
  checkout's `.blueprint/journal/sessions/`, the one folder every worktree of
  the clone reads.
- **On more than one machine:** one file per session in `.blueprint/work/`, on a
  branch of its own, `blueprint-work`, pushed to the shared remote. It never
  goes on the main branch or a task's branch, so claims stay out of the history
  and out of pull requests. A rejected push means someone claimed first: fetch,
  read again, decide again, and never force-push. Each clone checks the branch
  out once, in a worktree of its own. Without a shared remote, say so: agents
  on other machines cannot see each other's work.

The `blueprint-record` skill has the commands and the format. A memory tool the
state names may carry the claims too; it is not needed. When the entry file is
written, it says which route the project uses: ask the person whether agents
run on more than one machine when the state does not say.

## The coordinator

The coordinator is the agent or the person that starts the others and
integrates their branches. When people each start their own agent, whoever
merges a branch into the main branch is the coordinator for that merge.

1. **Integrate one branch at a time,** after its agent has finished and
   reported, and a reviewer that never saw how it was built approved it. Who
   builds a task does not review it: the entry file's rule says how the
   reviewer is started and what it gets. Conflicts are resolved in the main checkout, keeping both sides,
   and never by reverting another agent's lines.
2. **Run the tests the work mode says** before merging, or before pushing or
   deploying.
3. **Record for everyone:** the state, the decisions and the test plan, from
   what each agent reported in its session record. Commit the session records
   written in the main checkout.
4. **Remove the worktree once its branch is merged,** in the same session.
   Check "merged" against the remote main branch, because a local one is often
   behind: `git merge-base --is-ancestor <branch> origin/main`. Then
   `git worktree remove`, delete the branch, and `git worktree prune`. A worktree
   with uncommitted changes or unmerged commits is not finished: keep it, or ask
   the person before discarding anything. A worktree whose session record is
   still open belongs to an agent that is working: never remove it. Each
   worktree holds its own dependencies and build output, and left behind they
   fill the disk.

## The work mode

Parallel work spends most of its tokens on agents rereading the code and
rerunning tests their change does not touch. The work mode says how much of that
the project pays for. Ask the person once which one, with the recommendation:
token-saving for the everyday flow of features and fixes, full for risky work.
They change it later by saying so.

| | Full | Token-saving |
|---|---|---|
| Model and effort of each worker | The strongest the person uses, for every worker | A cheaper model or a lower effort for small, clear tasks; the strongest for hard or cross-cutting ones. The coordinator picks per task |
| Tests a worker runs before reporting | Every check the entry file lists | The fast checks (format, lint, types), its new tests, and the tests of what its change touches |
| Tests the coordinator runs | Every check again, on each branch, before merging it | Every check once, on all the finished branches merged together, before pushing or deploying. A failure is traced to its branch by the area of the failing test |
| What a worker reports | Complete | Short: what changed, the tests added, what ran and its result |
| The review | Every check, and the reviewer's own tests | The fast checks, the delivery's tests, the reviewer's own tests, and the tests of what the change touches |
| A small fix | Always a worker: the coordinator never writes code | The coordinator may make a fix of a few lines with a clear cause itself, test first, in files no worker has claimed. It is reviewed like any delivery |
| A long script (a build, a release) | The coordinator may follow its output while it runs | It runs in the background, and the coordinator reads only the end of its log when it finishes |

Full suits a data migration, security, a release, or a first pass in an area
nobody has worked in. In both modes every change is proven by tests, every
task is reviewed by an agent that did not build it, and a check that could not
be run is said, never counted as passed.

## Unattended runs

The entry file says, in a few lines, what an agent does when the person starts a
run and leaves: three questions before it starts, a costly decision taken as
provisional, and a summary at the end. The `blueprint` skill has the whole of it.
