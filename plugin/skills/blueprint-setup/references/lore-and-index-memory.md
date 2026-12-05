# lore and Index Memory

This page is for you, the agent preparing the repository. Blueprint asks every
person for two connectors, and uses them when they are there:

| Connector | What it keeps for the project | Where it is |
|---|---|---|
| **lore** | The memory across sessions and agents: what each session did, the pages it compiles from them (gotchas, how things work), handoffs, and who is working on what | `https://app.lorememory.ai` |
| **Index Memory** | The wiki of the documents: a Documents Hub with one page per document of the documents folder, for people to read, search and share | `https://indexmem.app` |

Neither replaces a file. The documents in the repository are the source, and
everything Blueprint does works with them alone. lore remembers around them;
the Documents Hub is a copy of them that people read outside the repository.

## 1. Check before you ask

Find out whether each one is connected by using it, never by reading the state:

- **lore:** call one of its tools for this project, such as its status or a
  query. An answer means it is connected. A missing tool, a refusal or a 401
  means it is not.
- **Index Memory:** call one of its tools, such as the account or the list of
  databases. Same rule.

A connector that answers is used: say so in one line and go to sections 3
and 4. Do not ask the person about it.

## 2. When one is missing: ask, with how

Ask once, in one message for both, with what each gives this project and what
installing it takes. The person decides; you install nothing yourself.

**lore,** once per machine:

1. On macOS or Linux: `curl -fsSL https://app.lorememory.ai/web/install.sh | sh`.
   On Windows, in PowerShell: `irm https://app.lorememory.ai/web/install.ps1 | iex`.
2. The installer signs the machine in through the browser (an account is made
   there if the person has none), and registers lore and its capture hooks in
   every coding agent it finds: Claude Code, Codex, Cursor, the Gemini CLI.
3. The agents are restarted afterwards. This session will not see lore until
   then: say so.

Never declare lore in the project's `.mcp.json`. That file is committed, so it
could carry the key only as a variable, and the project's file overrides the
one the installer wrote for the user. In an app opened from the desktop the
variable is empty, the key goes out blank, lore answers 401, and the memory
tools disappear from a machine where they worked.

**Index Memory,** once per person:

- **claude.ai and Claude Desktop:** Settings → Connectors → Add custom
  connector, with the URL `https://indexmem.app/api/mcp`. The person approves
  the connection on an Index Memory page.
- **Claude Code:** `claude mcp add --scope user --transport http index-memory https://indexmem.app/api/mcp`,
  then `/mcp` to sign in.
- **Another agent:** an HTTP MCP server at `https://indexmem.app/api/mcp`, with
  the header `Authorization: Bearer <token>`. The person makes the token in
  Index Memory, Settings → Account → AI agents, and registers it in the agent's
  user configuration, never in a file of the project.

When the person says it is installed, check again as in section 1. When they
say no, or do not answer, the state says `memory: journal` or `wiki: none`, the
journal keeps recording, and the subject is closed for this project: offer it
again only if they bring it up.

## 3. lore in the project

1. Write `.ai-memory.toml` at the project root from
   [the example](../assets/project-files/ai-memory.toml.txt), with the
   workspace and the project the person uses in lore. Ask for them when you
   cannot read them from lore. The file is committed: every clone that carries
   it shares the same memory.
2. Set the state's `memory` to `lore`, through the `blueprint-record` skill.
3. Say what it records: the sessions, by itself, through the hooks; what an
   agent writes there on purpose follows lore's own instructions.

## 4. The Documents Hub in Index Memory

Read Index Memory's own guide before you write there: its `get_guide` tool,
the pages "Rules and errors", "The note file" and "Databases and properties".
What follows says what to build; that guide says how each call works.

### What it is

- **A workspace page for the project,** named as the project. If the person
  already has a workspace for it, use that one: look for it by name, and ask
  when two could be it.
- **Inside it, a database named Documents Hub,** with these properties:

  | Property | Type | Holds |
  |---|---|---|
  | `Document` | select | The document's name as the state's Documents table writes it, or `spec`, `playbook` |
  | `Situation` | select | `not-started`, `in-progress`, `ready` |
  | `Path` | text | The file's path in the repository: `docs/requirements.md` |
  | `Updated` | date | The day the page was last copied from the file |

  Properties belong to the person's account, not to one database: list them
  first and reuse one with the same name and type. When the name exists with
  another type, use `Blueprint document`, `Blueprint situation` and so on.
- **One page per Markdown file** of the documents folder, specs and playbooks
  included. Its title is the file's first heading. Its body is the rest of the
  file, as it is, except that a link to another document becomes a link to
  that document's page, `[[Its title]]`. A link to anything else stays as it is.

Set the state's `wiki` to `index-memory` followed by the database's id, through
the `blueprint-record` skill, so any session finds the Hub without searching.

### Keeping it true

- **The file is the source.** Whenever a document is written or changed, in the
  interview or in a task's delivery, its page is copied again in the same
  session, and `Updated` changes. A new file gets a new page; a deleted one
  sends its page to the trash.
- **Read the page before you overwrite it.** When the page says something the
  file does not, someone wrote in the Hub: show the difference, ask which one
  is right, and bring it into the file first. Never overwrite a person's text
  in silence.
- **When Index Memory does not answer,** write the file anyway, say that the
  Hub is behind, add it to the state's open points, and copy what is missing
  when it answers again.
