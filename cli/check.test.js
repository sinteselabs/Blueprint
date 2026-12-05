// What `blueprint check` has to find, on real folders in a temporary place.
// The same script `blueprint check` runs, which the blueprint-status skill calls.
// Run with: node --test "cli/**/*.test.js"

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";

import { run } from "./blueprint.js";
import { PACKAGE } from "./files.js";

const STATE = readFileSync(join(PACKAGE, "plugin", "skills", "blueprint-record", "assets", "state.example.md"), "utf8");
const MARKS = ["<!-- blueprint:start -->", "<!-- blueprint:end -->"];
let root;

async function cli(folder, ...argv) {
  const lines = [];
  const code = await run(argv, folder, (line) => lines.push(line));
  return { code, out: lines.join("\n") };
}

function put(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, "utf8");
}

/**
 * A project whose state is the filled example, with every file that state names.
 * `change` rewrites the state before it is written, to break one thing on purpose.
 */
function project(name, change = (text) => text) {
  const folder = join(root, name);
  put(join(folder, ".blueprint", "state.md"), change(STATE));
  put(join(folder, ".blueprint", "journal", "milestones.md"), "# Marcos\n\n| Data | O que foi alcançado |\n|---|---|\n| 2026-10-09 | A descrição do sistema ficou pronta |\n");
  put(join(folder, "docs", "system-description.md"), "# Descrição do sistema\n\n> **Em resumo:** a clínica marca consultas por telefone e perde horários.\n");
  put(join(folder, "docs", "requirements.md"), "# Requisitos\n\n> **Em resumo:** a recepção marca e cancela; o paciente confirma.\n");
  put(join(folder, "docs", "research.md"), "# Pesquisa\n\n> **Em resumo:** nada pesquisado ainda.\n");
  put(join(folder, "docs", "decisions.md"), "# Decisões\n\n## D-001 · Aplicativo web em vez de aplicativo de celular\n\n- **Decisão:** aplicativo web.\n- **Situação:** decidida\n");
  return folder;
}

before(() => {
  // a path with an accent and a space, which is where this repository itself lives
  root = mkdtempSync(join(tmpdir(), "blueprint é check "));
});

after(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("blueprint check", () => {
  it("says nothing is wrong about a whole project", async () => {
    const { code, out } = await cli(project("whole"), "check");
    assert.equal(code, 0, out);
    assert.match(out, /nothing is wrong/);
    assert.match(out, /ok\s+the state file has its ten sections/);
    assert.ok(!out.includes("problem"), out);
  });

  it("finds a document the state calls ready and is not there, and says how to fix it", async () => {
    const folder = project("missing-document");
    rmSync(join(folder, "docs", "system-description.md"));
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /problem\s+every document the state names is there/);
    assert.match(out, /docs\/system-description\.md is not there/);
    assert.match(out, /fix: /);
    assert.match(out, /1 problem found/);
  });

  it("finds a count that does not agree with the checklist", async () => {
    const folder = project("counts", (text) => text.replace("| requirements | open | 2 of 3 |", "| requirements | open | 1 of 3 |"));
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /problem\s+the steps and their counts agree/);
    assert.match(out, /requirements says 1 of 3, and the checklist has 2 of 3/);
  });

  it("finds a step that is advanced with a question unanswered", async () => {
    const folder = project("advanced", (text) => text.replace("| requirements | open | 2 of 3 |", "| requirements | advanced | 2 of 3 |"));
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /requirements is advanced with 2 of 3 answered/);
  });

  it("finds a leftover of a template in a ready document", async () => {
    const folder = project("leftover");
    put(join(folder, "docs", "system-description.md"), "# Descrição do sistema\n\n> **Em resumo:** {{WHAT_IT_IS}}\n");
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /problem\s+no ready document carries a leftover of its template/);
  });

  it("allows official blueprint:planned markers in a ready document", async () => {
    const withRoadmap = (text) => text.replace("| decisions | ready | docs/decisions.md |", "| decisions | ready | docs/decisions.md |\n| code-roadmap | ready | docs/code-roadmap.md |");
    const folder = project("planned-markers", withRoadmap);
    put(
      join(folder, "docs", "code-roadmap.md"),
      "# Code roadmap\n\n<!-- blueprint:planned -->\n## Planned\n\n| Area | Path | What will live there | Task |\n|---|---|---|---|\n| API | `src/api/` | Endpoints | 01-01 |\n<!-- /blueprint:planned -->\n",
    );

    const clean = await cli(folder, "check");
    assert.equal(clean.code, 0, clean.out);
    assert.match(clean.out, /nothing is wrong/);

    put(join(folder, "docs", "code-roadmap.md"), "# Code roadmap\n\n<!-- Template comment -->\n<!-- blueprint:planned -->\n<!-- /blueprint:planned -->\n");
    const dirty = await cli(folder, "check");
    assert.equal(dirty.code, 1, dirty.out);
    assert.match(dirty.out, /problem\s+no ready document carries a leftover of its template/);
    assert.match(dirty.out, /docs\/code-roadmap\.md/);
  });

  it("says it cannot tell whether a Documents Hub answers, and reports a wiki it cannot read", async () => {
    const hub = project("wiki-hub", (text) => text.replace("wiki: none", "wiki: index-memory 0192f3a8-6c1e-7b42-9d0a-00000000000a"));
    const clean = await cli(hub, "check");
    assert.equal(clean.code, 0, clean.out);
    assert.match(clean.out, /skipped\s+the Documents Hub answers/);

    const before = project("wiki-absent", (text) => text.replace("wiki: none\n", ""));
    const old = await cli(before, "check");
    assert.equal(old.code, 0, old.out);
    assert.ok(!old.out.includes("Documents Hub"), "a state written before the key has no hub to report");

    const wrong = project("wiki-wrong", (text) => text.replace("wiki: none", "wiki: notion"));
    const bad = await cli(wrong, "check");
    assert.equal(bad.code, 1, bad.out);
    assert.match(bad.out, /problem\s+the state says where the Documents Hub is/);
  });

  it("allows official blueprint:removed markers in a ready document", async () => {
    const folder = project("removed-markers");
    put(
      join(folder, "docs", "decisions.md"),
      "# Decisões\n\n## D-001 · Aplicativo web em vez de aplicativo de celular\n\n- **Decisão:** aplicativo web.\n- **Situação:** decidida\n\n<!-- blueprint:removed -->\n| Nº | Requisito | Removido por | Por quê |\n|---|---|---|---|\n| FR-07 | Lembrete por SMS | 03-02 | Custo |\n<!-- /blueprint:removed -->\n",
    );
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 0, out);
    assert.match(out, /nothing is wrong/);
  });

  it("finds a link between documents that leads nowhere", async () => {
    const folder = project("broken-link");
    put(join(folder, "docs", "system-description.md"), "# Descrição do sistema\n\nVeja os [requisitos](requirements.md) e o [plano](plan.md).\n");
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /problem\s+the links between documents lead somewhere/);
    assert.match(out, /points at plan\.md/);
    assert.ok(!out.includes("points at requirements.md"), "the link that leads somewhere is not reported");
  });

  it("checks Markdown files inside a directory listed in Documents instead of failing with EISDIR", async () => {
    const withDir = (text) => text.replace("| decisions | ready | docs/decisions.md |", "| decisions | ready | docs/decisions.md |\n| playbooks | ready | docs/playbooks/ |");
    const folder = project("docs-directory", withDir);
    put(join(folder, "docs", "playbooks", "backend.md"), "# Backend\n\nVeja [decisões](../decisions.md).\n");
    put(join(folder, "docs", "playbooks", "frontend.md"), "# Frontend\n\nSem links quebrados.\n");

    const clean = await cli(folder, "check");
    assert.equal(clean.code, 0, clean.out);
    assert.match(clean.out, /nothing is wrong/);

    put(join(folder, "docs", "playbooks", "frontend.md"), "# Frontend\n\nVeja [faltando](../missing.md) e {{PLACEHOLDER}}.\n");
    const dirty = await cli(folder, "check");
    assert.equal(dirty.code, 1, dirty.out);
    assert.match(dirty.out, /problem\s+no ready document carries a leftover of its template/);
    assert.match(dirty.out, /docs\/playbooks\/frontend\.md/);
    assert.match(dirty.out, /problem\s+the links between documents lead somewhere/);
    assert.match(dirty.out, /docs\/playbooks\/frontend\.md points at \.\.\/missing\.md/);
  });

  it("reports a ready directory in Documents that has no Markdown files", async () => {
    const withDir = (text) => text.replace("| decisions | ready | docs/decisions.md |", "| decisions | ready | docs/decisions.md |\n| playbooks | ready | docs/playbooks/ |");
    const folder = project("empty-docs-directory", withDir);
    mkdirSync(join(folder, "docs", "playbooks"), { recursive: true });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1, out);
    assert.match(out, /problem\s+every document the state names is there/);
    assert.match(out, /docs\/playbooks\/ has no Markdown files/);
  });

  it("finds a decision in the state that is not in the decisions record", async () => {
    const folder = project("lost-decision");
    put(join(folder, "docs", "decisions.md"), "# Decisões\n\nNenhuma ainda.\n");
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /problem\s+every decision in the state is in the decisions record/);
    assert.match(out, /D-001/);
  });

  it("finds a second state file inside the project", async () => {
    const folder = project("two-states");
    put(join(folder, "apps", "web", ".blueprint", "state.md"), STATE);
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /problem\s+there is one state file in this project/);
    assert.match(out, /apps\/web/);
  });

  it("finds a journal that is not there when the journal is what records", async () => {
    const folder = project("no-journal");
    rmSync(join(folder, ".blueprint", "journal"), { recursive: true });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /problem\s+the project journal is there/);
  });

  it("leaves the prepared repository alone while the plan is not closed", async () => {
    const { out } = await cli(project("not-time-yet"), "check");
    assert.match(out, /skipped\s+the repository is prepared for development \(the plan is not closed yet/);
  });

  it("asks for the Blueprint block once the plan is closed", async () => {
    const closed = (text) =>
      text
        .replace("| plan | not-started | 0 of 3 |", "| plan | closed | 3 of 3 |")
        .replace("- [ ] O que vem primeiro\n- [ ] Como o trabalho é verificado e entregue\n- [ ] Quem faz o quê", "- [x] O que vem primeiro\n- [x] Como o trabalho é verificado e entregue\n- [x] Quem faz o quê")
        .replace("| plan | not-started | - |", "| plan | ready | docs/plan.md |");
    const folder = project("plan-closed", closed);
    put(join(folder, "docs", "plan.md"), "# Plano\n\n> **Em resumo:** duas fases.\n");
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /problem\s+the repository is prepared for development/);
    assert.match(out, /AGENTS\.md has no Blueprint block/);

    put(join(folder, "AGENTS.md"), `# Projeto\n\n${MARKS[0]}\n## Blueprint\n\nO plano está em \`docs/plan.md\`, e o estado em \`.blueprint/state.md\`.\n${MARKS[1]}\n`);
    put(join(folder, "CLAUDE.md"), "See @AGENTS.md for how to work on this project.\n");
    const pointing = await cli(folder, "check");
    assert.equal(pointing.code, 1, "an agent that reads only GEMINI.md would still be blind here");
    assert.match(pointing.out, /problem\s+the agents' own files name AGENTS\.md/);
    assert.match(pointing.out, /GEMINI\.md/);

    put(join(folder, "GEMINI.md"), "See @AGENTS.md for how to work on this project.\n");
    const mapless = await cli(folder, "check");
    assert.equal(mapless.code, 1, "a prepared repository with no code roadmap makes an agent read the whole codebase");
    assert.match(mapless.out, /problem\s+there is a code roadmap/);
    assert.match(mapless.out, /code-roadmap\.md is not there/);

    put(join(folder, "docs", "code-roadmap.md"), "# Roteiro do código\n\n| Área | Caminho |\n|---|---|\n| Consultas | `src/consultas/` |\n\n<!-- blueprint:planned -->\n| Lembretes | `src/lembretes/` |\n<!-- /blueprint:planned -->\n");
    put(join(folder, "src", "consultas", "index.js"), "export {};\n");
    const again = await cli(folder, "check");
    assert.equal(again.code, 0, again.out);
    assert.match(again.out, /ok\s+there is a code roadmap/);
    assert.match(again.out, /ok\s+the code roadmap names only paths that exist/);
    assert.match(again.out, /ok\s+the repository is prepared for development/);
    assert.match(again.out, /ok\s+what the entry file names is there/);
    assert.match(again.out, /ok\s+the agents' own files name AGENTS\.md/);
  });

  it("finds a code roadmap row whose path is gone, and ignores planned rows", async () => {
    const closed = (text) =>
      text
        .replace("| plan | not-started | 0 of 3 |", "| plan | closed | 3 of 3 |")
        .replace("- [ ] O que vem primeiro\n- [ ] Como o trabalho é verificado e entregue\n- [ ] Quem faz o quê", "- [x] O que vem primeiro\n- [x] Como o trabalho é verificado e entregue\n- [x] Quem faz o quê")
        .replace("| plan | not-started | - |", "| plan | ready | docs/plan.md |");
    const folder = project("roadmap-stale", closed);
    put(join(folder, "docs", "plan.md"), "# Plano\n\n> **Em resumo:** duas fases.\n");
    put(join(folder, "AGENTS.md"), `${MARKS[0]}\n## Blueprint\n\nO plano está em \`docs/plan.md\`.\n${MARKS[1]}\n`);
    put(join(folder, "CLAUDE.md"), "See @AGENTS.md for how to work on this project.\n");
    put(join(folder, "GEMINI.md"), "See @AGENTS.md for how to work on this project.\n");
    put(join(folder, "docs", "code-roadmap.md"), "# Roteiro do código\n\n| Área | Caminho |\n|---|---|\n| Consultas | `src/consultas/` |\n| Pagamentos | `src/pagamentos/index.js` |\n\n<!-- blueprint:planned -->\n| Lembretes | `src/lembretes/` |\n<!-- /blueprint:planned -->\n");
    put(join(folder, "src", "consultas", "index.js"), "export {};\n");
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /problem\s+the code roadmap names only paths that exist/);
    assert.match(out, /src\/pagamentos\/index\.js/);
    assert.ok(!out.includes("src/lembretes/"), "a planned row describes code not written yet");

    put(join(folder, "docs", "code-roadmap.md"), "# Roteiro do código\n\n| Área | Caminho |\n|---|---|\n| Consultas | `src/consultas/` |\n| Modelo | {{`src/modelo/`}} |\n");
    const leftover = await cli(folder, "check");
    assert.match(leftover.out, /problem\s+the code roadmap has no leftover of its template/);
  });

  it("says plainly when there is no project here", async () => {
    const folder = join(root, "no-project");
    mkdirSync(folder, { recursive: true });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 2);
    assert.match(out, /I found no Blueprint project here/);
  });

  it("after init, says the project has not started instead of that nothing is here", async () => {
    // The first minute of a fresh install: Blueprint is there and the state file is not,
    // because the conversation writes it. That is not a missing piece.
    const folder = join(root, "just-installed");
    mkdirSync(folder, { recursive: true });
    await cli(folder, "init");
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 2);
    assert.match(out, /Blueprint is installed in this folder/);
    assert.match(out, /say what you want to do/);
    assert.doesNotMatch(out, /I found no Blueprint project here/);
  });

  it("says when the state file cannot be read as a state file", async () => {
    const folder = join(root, "unreadable");
    put(join(folder, ".blueprint", "state.md"), "this is not a state file\n");
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1);
    assert.match(out, /problem\s+the state file can be read/);
    assert.match(out, /state-format\.md/);
  });

  it("finds the project from a folder inside it", async () => {
    const folder = project("from-inside");
    mkdirSync(join(folder, "docs", "specs"), { recursive: true });
    const { code } = await cli(join(folder, "docs", "specs"), "check");
    assert.equal(code, 0);
  });

  it("gives the same result as JSON, for an agent to read", async () => {
    const folder = project("as-json");
    rmSync(join(folder, "docs", "requirements.md"));
    const { code, out } = await cli(folder, "check", "--json");
    assert.equal(code, 1);
    const result = JSON.parse(out);
    assert.equal(result.project, folder);
    assert.ok(result.checks.length > 5, "every check is in the result");
    const problem = result.checks.find((one) => one.how === "problem");
    assert.match(problem.what, /every document the state names is there/);
    assert.ok(problem.fix, "a problem comes with how to fix it");
    assert.ok(result.checks.some((one) => one.how === "skipped" && one.why), "and a skipped one says why");
  });
});

describe("blueprint check: the test plan", () => {
  const ARCHITECTURE = [
    "# Arquitetura",
    "",
    "## Quando algo falha",
    "",
    "| Nº | O que falha | O que o sistema faz | O que o usuário vê | Vem de |",
    "|---|---|---|---|---|",
    "| F-01 | O serviço de mensagens não responde | Tenta de novo duas vezes | \"O lembrete não saiu\" | FR-09 |",
    "",
    "## Qualidades",
    "",
    "| Nº | Qualidade | Meta | Como a arquitetura atende | Como é verificada | Vem de |",
    "|---|---|---|---|---|---|",
    "| Q-01 | Tempo de resposta | A agenda abre em menos de 1 segundo | Páginas estáticas | Medição depois do lançamento | NFR-01 |",
    "",
    "## Conferida contra os requisitos",
    "",
    "| Requisito | O que falta | O que foi feito |",
    "|---|---|---|",
    "| FR-09 | Nada envia o lembrete | Uma tarefa agendada na API |",
    "",
  ].join("\n");
  const PLAN = "# Plano\n\n## Tarefas\n\n1. Agenda: abre a agenda. Precisa: nada. Spec: `specs/01-01-agenda.md`\n2. Lembrete: envia o lembrete. Precisa: 01-01. Spec: `specs/01-02-lembrete.md`\n";
  const HEAD = "# Plano de testes\n\n| # | O que verificar | Nível | Vem de | Tarefa | Como | Situação |\n|---|---|---|---|---|---|---|\n";

  /** A project whose architecture is closed, and whose plan is closed when `planned`. */
  function verified(name, { testPlan, planned = false, ai = null } = {}) {
    const folder = project(name, (text) => {
      let state = text
        .replace("| architecture | not-started | 0 of 2 |", "| architecture | closed | 2 of 2 |")
        .replace("- [ ] Stack\n- [ ] Hospedagem", "- [x] Stack\n- [x] Hospedagem")
        .replace("| architecture | not-started | - |", "| architecture | ready | docs/architecture.md |");
      if (planned) {
        state = state
          .replace("| plan | not-started | 0 of 3 |", "| plan | closed | 3 of 3 |")
          .replace("- [ ] O que vem primeiro\n- [ ] Como o trabalho é verificado e entregue\n- [ ] Quem faz o quê", "- [x] O que vem primeiro\n- [x] Como o trabalho é verificado e entregue\n- [x] Quem faz o quê")
          .replace("| plan | not-started | - |", "| plan | ready | docs/plan.md |");
      }
      if (testPlan) state = state.replace("| decisions | ready | docs/decisions.md |", "| decisions | ready | docs/decisions.md |\n| test-plan | ready | docs/test-plan.md |");
      if (ai) state = state.replace("| decisions | ready | docs/decisions.md |", "| decisions | ready | docs/decisions.md |\n| ai-features | ready | docs/ai-features.md |");
      return state;
    });
    put(join(folder, "docs", "architecture.md"), ARCHITECTURE);
    if (planned) {
      put(join(folder, "docs", "plan.md"), PLAN);
      put(join(folder, "docs", "specs", "01-01-agenda.md"), "# Agenda\n");
      put(join(folder, "docs", "specs", "01-02-lembrete.md"), "# Lembrete\n");
    }
    if (testPlan) put(join(folder, "docs", "test-plan.md"), testPlan);
    if (ai) put(join(folder, "docs", "ai-features.md"), ai);
    return folder;
  }

  it("leaves the test plan alone while the architecture is not closed", async () => {
    const { out } = await cli(project("architecture-open"), "check");
    assert.match(out, /skipped\s+every quality target, failure case and AI feature has a row in the test plan \(the architecture is not closed yet/);
  });

  it("finds a quality target and a failure case with no test plan at all", async () => {
    const { code, out } = await cli(verified("no-test-plan"), "check");
    assert.equal(code, 1, out);
    assert.match(out, /problem\s+every quality target, failure case and AI feature has a row in the test plan/);
    assert.match(out, /F-01, Q-01: each one is to be verified and there is no test plan/);
  });

  it("finds an AI feature and a failure case that no row of the test plan comes from", async () => {
    const folder = verified("uncovered", {
      testPlan: `${HEAD}| T-001 | A agenda abre em menos de 1 segundo | medição depois do lançamento | Q-01 | 01-01 | O painel da hospedagem | a fazer |\n`,
      ai: "# Recursos de IA\n\n| Nº | O que faz | Para quem | Custo por uso |\n|---|---|---|---|\n| AI-01 | Resume o histórico | Recepção | uma chamada |\n",
    });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1, out);
    assert.match(out, /F-01, AI-01: no row of the test plan comes from it/);
    assert.ok(!/Q-01: no row/.test(out), out);
  });

  it("finds a row from the architecture that names no task, or a task the plan does not have", async () => {
    const folder = verified("taskless", {
      planned: true,
      testPlan: `${HEAD}| T-001 | A agenda abre rápido | medição depois do lançamento | Q-01 | - | O painel | a fazer |\n| T-002 | O lembrete tenta de novo | integração | F-01 | 03-09 | O teste do lembrete | a fazer |\n| T-003 | O plano gratuito cobre o site | por uma pessoa | D-001 | - | As páginas de preço | a fazer |\n`,
    });
    const { code, out } = await cli(folder, "check");
    assert.match(out, /ok\s+every quality target, failure case and AI feature has a row in the test plan/);
    assert.match(out, /problem\s+every test-plan row that comes from one of them names a task of the plan/);
    assert.match(out, /T-001 names no task; T-002 names 03-09, which the plan does not have/);
    assert.ok(!out.includes("T-003"), "a row from a decision may be checked by a person outside any task");
    assert.equal(code, 1);
  });

  it("says nothing is wrong when every row is covered and names its task", async () => {
    const folder = verified("covered", {
      planned: true,
      testPlan: `${HEAD}| T-001 | A agenda abre rápido | medição depois do lançamento | Q-01 | 01-01 | O painel | a fazer |\n| T-002 | O lembrete tenta de novo | integração | F-01 | 01-02 | O teste do lembrete | a fazer |\n`,
    });
    const { out } = await cli(folder, "check");
    assert.match(out, /ok\s+every quality target, failure case and AI feature has a row in the test plan/);
    assert.match(out, /ok\s+every test-plan row that comes from one of them names a task of the plan/);
  });

  it("does not guess the Task column of a test plan in an older shape", async () => {
    const folder = verified("older-shape", {
      planned: true,
      testPlan: "# Plano de testes\n\n| # | O que verificar | Vem de | Como | Situação |\n|---|---|---|---|---|\n| T-001 | A agenda abre rápido | Q-01 | O painel | a fazer |\n| T-002 | O lembrete tenta de novo | F-01 | O teste | a fazer |\n",
    });
    const { out } = await cli(folder, "check");
    assert.match(out, /ok\s+every quality target, failure case and AI feature has a row in the test plan/);
    assert.match(out, /skipped\s+every test-plan row that comes from one of them names a task of the plan \(the test plan's table does not have the template's 7 columns/);
  });
});

describe("blueprint check: the code and the documents", () => {
  const NUMBERED = "# Requisitos\n\n| Nº | Requisito | Prioridade | Vem de |\n|---|---|---|---|\n| FR-01 | A recepção cancela uma consulta | Primeira versão | o que a pessoa disse |\n| FR-02 | O paciente confirma a presença | Primeira versão | o que a pessoa disse |\n";

  /** A project whose requirements are numbered, so the code has something to point at. */
  function numbered(name, files = {}) {
    const folder = project(name);
    put(join(folder, "docs", "requirements.md"), NUMBERED);
    for (const [path, text] of Object.entries(files)) put(join(folder, ...path.split("/")), text);
    return folder;
  }

  it("skips the three while the project has no anchor in its code", async () => {
    const { code, out } = await cli(numbered("no-anchors"), "check");
    assert.equal(code, 0, out);
    assert.match(out, /skipped\s+no anchor in the code names an id the documents do not have \(there is no anchor/);
    assert.match(out, /skipped\s+a task whose done-when list is complete is anchored in the code/);
  });

  it("finds an anchor the code has and no document has", async () => {
    const folder = numbered("orphan", { "src/old.js": "// FR-99: ninguém escreveu isso.\nexport function mystery() {}\n" });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1, out);
    assert.match(out, /problem\s+no anchor in the code names an id the documents do not have/);
    assert.match(out, /FR-99: the code names it and no document does/);
    assert.match(out, /fix: /);
  });

  it("finds a task spec that comes from an id no document has", async () => {
    const folder = numbered("broken-trace", {
      "src/cancel.js": "// FR-01\nexport function cancel() {}\n",
      "docs/specs/01-01-cancelar.md": "# Cancelar\n\n## Vem de\n\nFR-01, FR-42\n",
    });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1, out);
    assert.match(out, /problem\s+every task spec comes from an id the documents have/);
    assert.match(out, /01-01-cancelar\.md comes from FR-42/);
  });

  it("finds a task that says it is done and is anchored nowhere", async () => {
    const folder = numbered("drift", {
      "src/cancel.js": "// FR-01\nexport function cancel() {}\n",
      "docs/specs/01-02-confirmar.md": "# Confirmar\n\n## Quando está pronta\n\n- [x] O paciente confirma\n\n## Vem de\n\nFR-02\n",
    });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1, out);
    assert.match(out, /problem\s+a task whose done-when list is complete is anchored in the code/);
    assert.match(out, /01-02-confirmar\.md: the task says it is done and nothing in the code carries the id/);
  });

  it("says nothing is wrong when the code and the documents agree", async () => {
    const folder = numbered("agreeing", {
      "src/cancel.js": "// FR-01\nexport function cancel() {}\n",
      "src/confirm.js": "// FR-02\nexport function confirm() {}\n",
      "docs/specs/01-01-cancelar.md": "# Cancelar\n\n## Quando está pronta\n\n- [x] A recepção cancela\n\n## Vem de\n\nFR-01\n",
      "docs/specs/01-02-confirmar.md": "# Confirmar\n\n## Quando está pronta\n\n- [x] O paciente confirma\n\n## Vem de\n\nFR-02\n",
    });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 0, out);
    assert.match(out, /ok\s+no anchor in the code names an id the documents do not have/);
    assert.match(out, /ok\s+every task spec comes from an id the documents have/);
    assert.match(out, /ok\s+a task whose done-when list is complete is anchored in the code/);
  });

  it("does not fire on a task that is not finished yet", async () => {
    const folder = numbered("unfinished", {
      "src/cancel.js": "// FR-01\nexport function cancel() {}\n",
      "docs/specs/01-02-confirmar.md": "# Confirmar\n\n## Quando está pronta\n\n- [ ] O paciente confirma\n\n## Vem de\n\nFR-02\n",
    });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 0, out);
    assert.match(out, /skipped\s+a task whose done-when list is complete is anchored in the code \(no task spec has its done-when list complete yet\)/);
  });

  /** A numbered project whose state says D-001 was replaced by D-002. */
  function replacedDecision(name, files = {}) {
    const folder = project(name, (text) =>
      text.replace(/^- D-001 · (.*) · decided$/m, "- D-001 · $1 · replaced\n- D-002 · Aplicativo de celular · decided"));
    put(join(folder, "docs", "requirements.md"), NUMBERED);
    put(join(folder, "docs", "decisions.md"), "# Decisões\n\n## D-001 · Aplicativo web\n\n- **Situação:** substituída por D-002\n\n## D-002 · Aplicativo de celular\n\n- **Situação:** decidida\n");
    for (const [path, text] of Object.entries(files)) put(join(folder, ...path.split("/")), text);
    return folder;
  }

  it("skips the replaced-decision check while no decision is replaced", async () => {
    const { out } = await cli(numbered("none-replaced"), "check");
    assert.match(out, /skipped\s+nothing in the code or in an open task still serves a replaced decision \(the state has no replaced decision\)/);
  });

  it("reads a provisional decision as one still in force", async () => {
    const folder = project("provisional", (text) => text.replace(/^(- D-001 · .*) · decided$/m, "$1 · provisional"));
    put(join(folder, "docs", "requirements.md"), NUMBERED);
    put(join(folder, "src", "web.js"), "// FR-01, D-001\nexport function agenda() {}\n");
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 0, out);
    assert.match(out, /ok\s+every decision in the state is in the decisions record/);
    assert.match(out, /skipped\s+nothing in the code or in an open task still serves a replaced decision \(the state has no replaced decision\)/);
  });

  it("finds code and an open task that still serve a replaced decision", async () => {
    const folder = replacedDecision("still-replaced", {
      "src/web.js": "// FR-01, D-001: a agenda é uma página web.\nexport function agenda() {}\n",
      "docs/specs/01-03-agenda.md": "# Agenda\n\n## Quando está pronta\n\n- [ ] A agenda abre\n\n## Vem de\n\nFR-01, D-001\n",
    });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 1, out);
    assert.match(out, /problem\s+nothing in the code or in an open task still serves a replaced decision/);
    assert.match(out, /src\/web\.js names D-001/);
    assert.match(out, /01-03-agenda\.md comes from D-001/);
  });

  it("does not report the task that moves the code to the decision that replaced it", async () => {
    const folder = replacedDecision("moving", {
      "src/app.js": "// FR-01, D-002\nexport function agenda() {}\n",
      "docs/specs/02-01-celular.md": "# Celular\n\n## Quando está pronta\n\n- [ ] A agenda abre no celular\n\n## Vem de\n\nFR-01, D-002, que substitui D-001\n",
      "docs/specs/01-01-web.md": "# Web\n\n## Quando está pronta\n\n- [x] A agenda abre\n\n## Vem de\n\nFR-01, D-001\n",
    });
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 0, out);
    assert.match(out, /ok\s+nothing in the code or in an open task still serves a replaced decision/);
  });

  it("skips the three when the documents live in a tool", async () => {
    const folder = project("in-a-tool", (text) => text.replace("documents_at: docs/", "documents_at: notion"));
    const { code, out } = await cli(folder, "check");
    assert.equal(code, 0, out);
    assert.match(out, /skipped\s+no anchor in the code names an id the documents do not have \(the documents are in notion/);
  });
});
