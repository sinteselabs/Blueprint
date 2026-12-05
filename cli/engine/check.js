#!/usr/bin/env node
// The project check. It only reads, and it always gives the same answer, which
// is why it is a script and not a list for an agent to follow.
//
// `blueprint check` runs this file, and the blueprint-status skill tells an agent
// to run that command, so there is one source for the check.
// Run it from the project folder, or give the folder as an argument:
//
//     node check.js [folder] [--json]
//
// Exit code 0 when nothing is wrong, 1 when something is, 2 when it could not
// run at all. The list it goes through is in
// plugin/skills/blueprint-status/references/check-list.md.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

const SECTIONS = [
  "Project kind", "Criteria the person declared", "Steps", "Documents", "Main questions",
  "Refinement questions left for later", "Answers", "Decisions", "Open points", "Next question",
];
const STEPS = ["system-description", "requirements", "modeling", "architecture", "plan"];
const STEP_SITUATIONS = ["not-started", "open", "advanced", "closed"];
const DOCUMENT_SITUATIONS = ["not-started", "in-progress", "ready"];
const MARKS = { start: "<!-- blueprint:start -->", end: "<!-- blueprint:end -->" };
const BLUEPRINT_MARKS = /<!--\s*\/?blueprint:(?:start|end|planned|removed)\s*-->/g;
const LINK = /(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

/**
 * The anchor engine, `explain.js`, which sits beside this file. There is one source
 * for what an anchor is, so this check never disagrees with what `why` and `trace`
 * answer. Null when it cannot be loaded, and then the four
 * checks that need it say they were skipped instead of guessing.
 */
async function anchorEngine() {
  const path = join(dirname(import.meta.filename), "explain.js");
  if (!existsSync(path)) return null;
  try {
    return await import(`file:///${path.replace(/\\/g, "/")}`);
  } catch {
    return null;
  }
}

const ANCHOR_CHECKS = [
  "no anchor in the code names an id the documents do not have",
  "every task spec comes from an id the documents have",
  "a task whose done-when list is complete is anchored in the code",
  "nothing in the code or in an open task still serves a replaced decision",
];

const TEST_PLAN_CHECKS = [
  "every quality target, failure case and AI feature has a row in the test plan",
  "every test-plan row that comes from one of them names a task of the plan",
];
// The columns of the test plan's table, in the template's order. Headings are written
// in the document language, so the Task column is found by its place, not its name.
const TEST_PLAN_COLUMNS = 7;
const TASK_COLUMN = 4;

/** The cells of every table row in a document whose first cell matches `first`. */
function idRows(text, first) {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().startsWith("|"))
    .map((line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim()))
    .filter((cells) => first.test(cells[0]));
}

/**
 * Whether what the architecture and the AI features say must be verified reaches the
 * test plan, and whether each of those rows names the task that builds it. Only ids
 * and the shape of the tables are read: the documents are written in the person's language.
 */
function testPlan(state, documentText, { ok, problem, skipped }) {
  const closed = (step) => state.steps.some((row) => row.step === step && row.situation === "closed");
  if (!closed("architecture")) {
    for (const what of TEST_PLAN_CHECKS) skipped(what, "the architecture is not closed yet, and the test plan is written after it");
    return;
  }
  const targets = [
    ...idRows(documentText("architecture") || "", /^[QF]-\d+$/),
    ...idRows(documentText("ai-features") || "", /^AI-\d+$/),
  ].map(([id]) => id);
  const plan = documentText("test-plan");
  const tests = plan ? idRows(plan, /^T-\d+$/) : [];
  const names = (cells, id) => cells.slice(1).some((cell) => new RegExp(`\\b${id}\\b`).test(cell));

  if (!targets.length) {
    skipped(TEST_PLAN_CHECKS[0], "the architecture numbers no quality target or failure case, and there is no numbered AI feature");
  } else if (!plan) {
    problem(TEST_PLAN_CHECKS[0], `${targets.join(", ")}: each one is to be verified and there is no test plan. The blueprint-record skill writes it, one row for each`);
  } else {
    const uncovered = targets.filter((id) => !tests.some((cells) => names(cells, id)));
    if (uncovered.length) problem(TEST_PLAN_CHECKS[0], `${uncovered.join(", ")}: no row of the test plan comes from it. Add one, with what is checked, at which level, and the task that builds it`);
    else ok(TEST_PLAN_CHECKS[0]);
  }

  const traced = tests.filter((cells) => targets.some((id) => names(cells, id)));
  const tasks = new Set(
    [...(documentText("plan") || "").matchAll(/specs\/(\d+-\d+)-[^`\s]*\.md/g)].map(([, id]) => id),
  );
  if (!closed("plan")) skipped(TEST_PLAN_CHECKS[1], "the plan is not closed yet, so its tasks are still being written");
  else if (!traced.length) skipped(TEST_PLAN_CHECKS[1], "no row of the test plan comes from a quality target, a failure case or an AI feature");
  else if (!tasks.size) skipped(TEST_PLAN_CHECKS[1], "the plan names no task spec, so there is no task number to look for");
  else if (traced.some((cells) => cells.length !== TEST_PLAN_COLUMNS)) {
    skipped(TEST_PLAN_CHECKS[1], `the test plan's table does not have the template's ${TEST_PLAN_COLUMNS} columns, so its Task column cannot be found`);
  } else {
    const loose = traced
      .map((cells) => {
        const named = cells[TASK_COLUMN].match(/\b\d+-\d+\b/g) || [];
        if (!named.length) return `${cells[0]} names no task`;
        const unknown = named.filter((id) => !tasks.has(id));
        return unknown.length ? `${cells[0]} names ${unknown.join(", ")}, which the plan does not have` : null;
      })
      .filter(Boolean);
    if (loose.length) problem(TEST_PLAN_CHECKS[1], `${loose.join("; ")}. A row nobody builds is not tested: name the task whose spec implements it, and list the row in that spec's Tests line`);
    else ok(TEST_PLAN_CHECKS[1]);
  }
}

/** The project folder: the one given, or the nearest one above with `.blueprint/state.md`. */
export function findProject(from) {
  let at = resolve(from);
  for (;;) {
    if (existsSync(join(at, ".blueprint", "state.md"))) return at;
    const up = dirname(at);
    if (up === at) return null;
    at = up;
  }
}

function rows(lines) {
  return lines
    .filter((line) => line.trim().startsWith("|"))
    .map((line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim()))
    .filter((cells) => !cells.every((cell) => /^:?-+:?$/.test(cell)))
    .slice(1);
}

/** The state file, read as the parts the check needs. Throws when it cannot be read at all. */
export function readState(project) {
  const text = readFileSync(join(project, ".blueprint", "state.md"), "utf8");
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trim() !== "---") throw new Error("the file does not open with a header between two --- lines");
  const end = lines.findIndex((line, i) => i > 0 && line.trim() === "---");
  if (end < 0) throw new Error("the header is never closed with ---");
  const header = {};
  for (const line of lines.slice(1, end)) {
    const match = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (match) header[match[1]] = match[2].trim();
  }
  const sections = {};
  let current = null;
  let fenced = false;
  for (const line of lines.slice(end + 1)) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (!fenced && line.startsWith("## ")) {
      current = line.slice(3).trim();
      sections[current] = [];
    } else if (current) sections[current].push(line);
  }
  const steps = rows(sections.Steps || []).map(([step, situation, count]) => ({ step, situation, count }));
  const documents = rows(sections.Documents || []).map(([document, situation, where]) => ({ document, situation, where }));
  const answered = {};
  let step = null;
  for (const line of sections["Main questions"] || []) {
    if (line.startsWith("### ")) {
      step = line.slice(4).trim();
      answered[step] = { done: 0, total: 0 };
    } else if (step && /^\s*- \[[ xX]\] /.test(line)) {
      answered[step].total += 1;
      if (/^\s*- \[[xX]\]/.test(line)) answered[step].done += 1;
    }
  }
  const decisions = (sections.Decisions || [])
    .map((line) => /^- (D-\d+) · (.*) · (\S+)\s*$/.exec(line.trim()))
    .filter(Boolean)
    .map(([, id, title, situation]) => ({ id, title, situation }));
  return { text, header, sections, steps, documents, answered, decisions };
}

function documentsFolder(state) {
  const at = state.header.documents_at || "docs/";
  return /^[a-z]+$/i.test(at) && !at.includes("/") ? null : at; // a tool's name, not a folder
}

/**
 * Whether the code and the documents still agree: the four checks that make the
 * project notice when understanding has decayed. They never fire on a project that
 * has no anchors yet, because having none is the normal state of a project whose
 * code came first.
 */
async function codeAndDocuments(project, replaced, { ok, problem, skipped }) {
  const engine = await anchorEngine();
  if (!engine) {
    const why = "explain.js could not be loaded, and it is what knows how to read anchors";
    for (const what of ANCHOR_CHECKS) skipped(what, why);
    return;
  }
  const state = engine.readState(project);
  const says = engine.catalogue(project, state);
  const found = engine.anchors(project, state);
  const specs = engine.taskSpecs(project, state);

  if (!says.size) {
    for (const what of ANCHOR_CHECKS) skipped(what, "the documents do not number anything yet, so there is nothing for the code to point at");
    return;
  }

  if (!found.length) {
    skipped(ANCHOR_CHECKS[0], "there is no anchor in this project's code yet");
  } else {
    const orphans = [...new Set(found.map((anchor) => anchor.id))].filter((id) => !says.has(id)).sort();
    if (orphans.length) {
      problem(ANCHOR_CHECKS[0], `${orphans.join(", ")}: the code names it and no document does. Either a document lost it, or the anchor is wrong. The blueprint-explain skill's trace says where each one is`);
    } else ok(ANCHOR_CHECKS[0]);
  }

  if (!specs.length) {
    skipped(ANCHOR_CHECKS[1], "there is no task spec yet");
  } else {
    const broken = specs.flatMap((spec) => spec.ids.filter((id) => !says.has(id)).map((id) => `${spec.path} comes from ${id}`));
    if (broken.length) {
      problem(ANCHOR_CHECKS[1], `${broken.join("; ")}, and no document has that id. Fix the spec, or put the requirement back in the document`);
    } else ok(ANCHOR_CHECKS[1]);
  }

  const delivered = specs.filter((spec) => spec.done && spec.ids.some((id) => says.has(id)));
  const anchored = new Set(found.map((anchor) => anchor.id));
  if (!found.length) {
    skipped(ANCHOR_CHECKS[2], "this project does not use anchors yet, so there is nothing to compare a finished task against");
  } else if (!delivered.length) {
    skipped(ANCHOR_CHECKS[2], "no task spec has its done-when list complete yet");
  } else {
    const drifted = delivered.filter((spec) => !spec.ids.some((id) => anchored.has(id)));
    if (drifted.length) {
      problem(ANCHOR_CHECKS[2], `${drifted.map((spec) => spec.path).join(", ")}: the task says it is done and nothing in the code carries the id it comes from. Either the code lost it, or the task is not done`);
    } else ok(ANCHOR_CHECKS[2]);
  }

  // A spec that names a replaced decision and a later one still in force is the change
  // that moves the code from the old to the new: it is how the problem gets fixed.
  const number = (id) => Number(id.slice(2));
  const replacing = (spec, id) =>
    spec.ids.some((other) => other.startsWith("D-") && !replaced.includes(other) && number(other) > number(id));
  if (!replaced.length) {
    skipped(ANCHOR_CHECKS[3], "the state has no replaced decision");
  } else {
    const stale = [
      ...[...new Set(found.filter((anchor) => replaced.includes(anchor.id)).map((anchor) => `${anchor.path} names ${anchor.id}`))],
      ...specs.filter((spec) => !spec.done).flatMap((spec) => spec.ids.filter((id) => replaced.includes(id) && !replacing(spec, id)).map((id) => `${spec.path} comes from ${id}`)),
    ];
    if (stale.length) {
      problem(ANCHOR_CHECKS[3], `${stale.join("; ")}, and the state says that decision was replaced. What was built on it is a change to make: the decisions record says which decision replaced it`);
    } else ok(ANCHOR_CHECKS[3]);
  }
}

/** Every check, in the order of references/check-list.md. Each one says ok, problem or skipped. */
export async function check(project) {
  const found = [];
  const ok = (what) => found.push({ how: "ok", what });
  const problem = (what, fix) => found.push({ how: "problem", what, fix });
  const skipped = (what, why) => found.push({ how: "skipped", what, why });
  const read = (path) => readFileSync(join(project, path), "utf8");
  const there = (path) => existsSync(join(project, path));

  let state;
  try {
    state = readState(project);
  } catch (error) {
    problem("the state file can be read", `${error.message}. The format is in the Blueprint skill blueprint-record, references/state-format.md`);
    return found;
  }

  const missingSections = SECTIONS.filter((name) => !(name in state.sections));
  if (missingSections.length) problem("the state file has its ten sections", `missing: ${missingSections.join(", ")}`);
  else ok("the state file has its ten sections");

  const counts = [];
  for (const { step, situation, count } of state.steps) {
    if (!STEP_SITUATIONS.includes(situation)) counts.push(`${step} is '${situation}', not one of ${STEP_SITUATIONS.join(", ")}`);
    const match = /^(\d+) of (\d+)$/.exec(count);
    if (!match) {
      counts.push(`${step} has '${count}' main questions, which is not written like '2 of 4'`);
      continue;
    }
    const [done, total] = [Number(match[1]), Number(match[2])];
    const checklist = state.answered[step];
    if (checklist && (checklist.done !== done || checklist.total !== total)) {
      counts.push(`${step} says ${done} of ${total}, and the checklist has ${checklist.done} of ${checklist.total}`);
    }
    if (situation === "not-started" && done) counts.push(`${step} is not-started with ${done} answered`);
    if (situation === "open" && total && done >= total) counts.push(`${step} is open with every question answered: it is advanced`);
    if (["advanced", "closed"].includes(situation) && done !== total) counts.push(`${step} is ${situation} with ${done} of ${total} answered`);
  }
  const missingSteps = STEPS.filter((name) => !state.steps.some((row) => row.step === name));
  if (missingSteps.length) counts.push(`the steps ${missingSteps.join(", ")} are missing from the table`);
  if (counts.length) problem("the steps and their counts agree", counts.join("; "));
  else ok("the steps and their counts agree");

  if (state.text.includes("{{")) problem("no template placeholder is left in the state", "a {{...}} is still there: fill it in or take it out");
  else ok("no template placeholder is left in the state");

  const folder = documentsFolder(state);
  if (!folder) {
    skipped("the documents are where the state says", `the documents are in ${state.header.documents_at}, not in this folder`);
    for (const what of TEST_PLAN_CHECKS) skipped(what, `the documents are in ${state.header.documents_at}, so the test plan cannot be read from this folder`);
    for (const what of ANCHOR_CHECKS) {
      skipped(what, `the documents are in ${state.header.documents_at}, so what the code points at cannot be read from this folder`);
    }
  } else {
    const isDir = (path) => statSync(join(project, path)).isDirectory();
    const documentFiles = (where) => {
      if (!isDir(where)) return [where];
      return readdirSync(join(project, where), { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
        .map((entry) => join(where, entry.name).split(sep).join("/"))
        .sort();
    };
    const missing = [];
    const leftovers = [];
    for (const { document, situation, where } of state.documents) {
      if (!DOCUMENT_SITUATIONS.includes(situation)) missing.push(`${document} is '${situation}', not one of ${DOCUMENT_SITUATIONS.join(", ")}`);
      if (situation === "not-started") continue;
      if (where === "-" || !where) {
        missing.push(`${document} is ${situation} and has no place in 'Where'`);
        continue;
      }
      if (!there(where)) missing.push(`${document} is ${situation} and ${where} is not there`);
      else if (situation === "ready") {
        const files = documentFiles(where);
        if (!files.length) {
          missing.push(`${document} is ${situation} and ${where} has no Markdown files`);
          continue;
        }
        for (const file of files) {
          const text = read(file).replace(BLUEPRINT_MARKS, "");
          if (text.includes("{{") || text.includes("<!--")) leftovers.push(file);
        }
      }
    }
    if (missing.length) problem("every document the state names is there", `${missing.join("; ")}. Either write it, or say in the state where it went`);
    else ok("every document the state names is there");
    if (leftovers.length) problem("no ready document carries a leftover of its template", `${leftovers.join(", ")}: a {{...}} or a template comment is still in it`);
    else ok("no ready document carries a leftover of its template");

    const broken = [];
    for (const { situation, where } of state.documents) {
      if (situation === "not-started" || !where || where === "-" || !there(where)) continue;
      for (const file of documentFiles(where)) {
        for (const [, target] of read(file).matchAll(LINK)) {
          if (/^(https?:|mailto:|#|<)/.test(target)) continue;
          const path = join(project, dirname(file), decodeURIComponent(target.split("#")[0]));
          if (!existsSync(path)) broken.push(`${file} points at ${target}`);
        }
      }
    }
    if (broken.length) problem("the links between documents lead somewhere", `${broken.join("; ")}. Fix the link or write the file`);
    else ok("the links between documents lead somewhere");

    const plan = state.documents.find((row) => row.document === "plan");
    if (plan && plan.situation !== "not-started" && plan.where !== "-" && there(plan.where)) {
      const named = [...read(plan.where).matchAll(/`([^`]*specs\/[^`]+\.md)`/g)].map(([, path]) => path);
      const absent = named.filter((path) => !there(join(dirname(plan.where), path)) && !there(path));
      if (!named.length) skipped("the plan's tasks have their specs", "the plan names no spec file yet");
      else if (absent.length) problem("the plan's tasks have their specs", `${absent.join(", ")}: the plan names it and it is not there`);
      else ok("the plan's tasks have their specs");
    } else skipped("the plan's tasks have their specs", "there is no plan yet");

    const record = state.documents.find((row) => row.document === "decisions");
    if (state.decisions.length && record && record.where !== "-" && there(record.where)) {
      const text = read(record.where);
      const absent = state.decisions.filter(({ id }) => !text.includes(id));
      if (absent.length) problem("every decision in the state is in the decisions record", `${absent.map((d) => d.id).join(", ")}: the state names it and the record does not`);
      else ok("every decision in the state is in the decisions record");
    } else if (state.decisions.length) problem("every decision in the state is in the decisions record", "the state names decisions and there is no decisions record");
    else ok("every decision in the state is in the decisions record");

    const documentText = (name) => {
      const row = state.documents.find((one) => one.document === name);
      return row && row.situation !== "not-started" && row.where && row.where !== "-" && there(row.where) && !isDir(row.where) ? read(row.where) : null;
    };
    testPlan(state, documentText, { ok, problem, skipped });

    const replaced = state.decisions.filter(({ situation }) => situation === "replaced").map(({ id }) => id);
    await codeAndDocuments(project, replaced, { ok, problem, skipped });
  }

  for (const kind of ["memory", "observability"]) {
    const value = state.header[kind];
    if (value === "journal") {
      const journal = join(".blueprint", "journal");
      if (!there(journal)) problem(`the project journal is there, which is where ${kind} goes`, "create .blueprint/journal/ with the milestones and one record per session");
      else if (!readdirSync(join(project, journal), { recursive: true }).some((name) => String(name).endsWith(".md"))) {
        problem(`the project journal is there, which is where ${kind} goes`, ".blueprint/journal/ is empty: the session record and the milestones go there");
      } else ok(`the project journal is there, which is where ${kind} goes`);
    } else skipped(`${kind} answers`, `${kind} is ${value}, and a script cannot tell whether it is answering`);
  }

  // A state written before the wiki key existed has none, which means no Documents Hub.
  const wiki = state.header.wiki;
  if (wiki && wiki !== "none") {
    if (!/^index-memory \S+$/.test(wiki)) problem("the state says where the Documents Hub is", `wiki is '${wiki}': write none, or index-memory and the Documents Hub's id`);
    else skipped("the Documents Hub answers", `wiki is ${wiki}, and a script cannot tell whether Index Memory is answering`);
  }

  const second = [];
  const walk = (at, depth) => {
    if (depth > 3) return;
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      if (!entry.isDirectory() || ["node_modules", ".git", "dist", "build"].includes(entry.name)) continue;
      const here = join(at, entry.name);
      if (existsSync(join(here, ".blueprint", "state.md"))) second.push(relative(project, here).split(sep).join("/"));
      else walk(here, depth + 1);
    }
  };
  walk(project, 1);
  if (second.length) problem("there is one state file in this project", `${second.join(", ")} has another .blueprint/state.md. A project has one`);
  else ok("there is one state file in this project");

  const planClosed = state.steps.some((row) => row.step === "plan" && row.situation === "closed");
  if (!planClosed) skipped("the repository is prepared for development", "the plan is not closed yet, so it is not time");
  else {
    const entry = there("AGENTS.md") ? read("AGENTS.md") : "";
    if (!entry.includes(MARKS.start) || !entry.includes(MARKS.end)) {
      problem("the repository is prepared for development", "AGENTS.md has no Blueprint block: the blueprint-setup skill writes it, and without it an agent that opens this project does not know its rules");
    } else {
      const inside = entry.split(MARKS.start)[1].split(MARKS.end)[0];
      const absent = [...inside.matchAll(/`([^`]+\.md|[^`]+\/)`/g)].map(([, path]) => path).filter((path) => !there(path) && !path.includes("*"));
      if (absent.length) problem("what the entry file names is there", `${absent.join(", ")}: the block names it and it is not there`);
      else ok("what the entry file names is there");
      ok("the repository is prepared for development");
    }
    // An agent that reads only its own file opens a prepared project knowing none of its
    // rules. Claude Code reads CLAUDE.md; the Antigravity CLI reads GEMINI.md.
    const blind = ["CLAUDE.md", "GEMINI.md"].filter((name) => !(there(name) ? read(name) : "").includes("AGENTS.md"));
    if (blind.length) problem("the agents' own files name AGENTS.md", `${blind.join(" and ")}: an agent that reads only that file needs one line pointing at AGENTS.md, or it opens this project without its rules`);
    else ok("the agents' own files name AGENTS.md");

    const developers = Number(state.header.developers || "1");
    if (developers > 1 && folder) {
      const playbooks = join(folder, "playbooks");
      const many = there(playbooks) && readdirSync(join(project, playbooks)).filter((name) => name.endsWith(".md")).length >= 2;
      if (!many) problem("there is a playbook per role", `${developers} people develop this project, and ${playbooks} does not have one file per role`);
      else ok("there is a playbook per role");
    }

    // With no map of the code, an agent reads the whole codebase to find where to work.
    // Rows between the planned marks describe code that is not written yet, so they are not looked for.
    if (folder) {
      const roadmap = join(folder, "code-roadmap.md");
      if (!there(roadmap)) {
        problem("there is a code roadmap", `${roadmap} is not there: the blueprint-setup skill writes it, and without it an agent reads the codebase to find where to work`);
      } else {
        const text = read(roadmap);
        if (/\{\{/.test(text) || text.includes("<!-- Template")) {
          problem("the code roadmap has no leftover of its template", `${roadmap} still has a {{placeholder}} or the template comment`);
        } else {
          ok("there is a code roadmap");
          const written = text.replace(/<!-- blueprint:planned -->[\s\S]*?<!-- \/blueprint:planned -->/g, "");
          const lines = written.split("\n").filter((line) => line.trimStart().startsWith("|"));
          const paths = lines.flatMap((line) => [...line.matchAll(/`([^`\s*]+)`/g)].map(([, path]) => path)).filter((path) => path.includes("/") || /\.[A-Za-z0-9]{1,6}$/.test(path));
          const gone = [...new Set(paths)].filter((path) => !there(path.replace(/^\.\//, "")));
          if (gone.length) problem("the code roadmap names only paths that exist", `${gone.join(", ")}: the roadmap names ${gone.length === 1 ? "it" : "them"} and ${gone.length === 1 ? "it is" : "they are"} not there. Update the row where it moved, or move it to the planned block if the code is not written yet`);
          else ok("the code roadmap names only paths that exist");
        }
      }
    }
  }
  return found;
}

export function report(found) {
  const lines = found.map(({ how, what, fix, why }) => {
    const head = `  ${how.padEnd(8)} ${what}`;
    if (how === "problem") return `${head}\n           fix: ${fix}`;
    if (how === "skipped") return `${head} (${why})`;
    return head;
  });
  const problems = found.filter(({ how }) => how === "problem").length;
  lines.push(problems ? `${problems} problem${problems === 1 ? "" : "s"} found` : "nothing is wrong");
  return lines.join("\n");
}

export async function main(argv, from, write) {
  const json = argv.includes("--json");
  const given = argv.find((argument) => !argument.startsWith("--"));
  const where = given ? resolve(from, given) : from;
  const project = findProject(where);
  if (!project) {
    // Blueprint installed and no state file is the normal first minute, not a problem:
    // the state is born from the conversation, so say what to do instead of what is missing.
    const installed = existsSync(join(where, ".blueprint", "installed.json"));
    const message = installed
      ? "Blueprint is installed in this folder, and no project has been started in it yet. Open your coding agent here and say what you want to do: the state file is written as the conversation goes."
      : "I found no Blueprint project here: there is no .blueprint/state.md in this folder or above it.";
    write(json ? JSON.stringify({ project: null, installed, checks: [] }, null, 2) : message);
    return 2;
  }
  let found;
  try {
    found = await check(project);
  } catch (error) {
    write(json ? JSON.stringify({ project, error: String(error.message) }, null, 2) : `I could not finish the check: ${error.message}`);
    return 2;
  }
  write(json ? JSON.stringify({ project, checks: found }, null, 2) : report(found));
  return found.some(({ how }) => how === "problem") ? 1 : 0;
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  process.exitCode = await main(process.argv.slice(2), process.cwd(), (line) => process.stdout.write(`${line}\n`));
}
