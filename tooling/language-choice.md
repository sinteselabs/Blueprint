# Language choice for Blueprint

## Recommendation

Keep the shipped CLI in dependency-free JavaScript on Node and the repository
checks/session tooling in Python. Do not rewrite the repository in Rust now.
The skills, references and templates are Markdown: changing implementation
language does not improve the reasoning, design or review content they carry.

The CLI has seven commands and a single npm package. Its current behavior is
covered by 86 Node tests, with CI on Windows, macOS and Linux using Node 22
and 24. Installation and update rules, Unicode paths, Markdown parsing and JSON
output would all need parity checks in a rewrite. The session harness primarily
starts external agent processes and retains their results; no measured
CPU-bound requirement currently justifies replacing it.

## Alternatives

| Option | Possible benefit | Additional work or limits |
|---|---|---|
| Keep Node/Python | Existing package, checks and contribution workflow remain usable | CLI users still need Node; repository maintainers need Python |
| Rust CLI, Python tooling | Native executable and potential startup/memory improvements | Build, test and distribute platform/architecture binaries; preserve all command, file and output contracts; npm needs an appropriate binary packaging strategy |
| Rewrite all executable code in Rust | One compiled implementation language | Also replaces checks and session harnesses without demonstrated user benefit; skills remain Markdown and third-party tools retain their own runtimes |

Rust supports the major desktop platforms. Cross-platform support does not
remove the release work: artifact selection, executable permissions, target
coverage and dependency/runtime compatibility still need testing. A Rust
implementation need not be installed through npm, but keeping the existing
`npx blueprintlabs` path is an explicit compatibility choice.

## Current measurements

A local Windows run on 2026-12-21 used Node v24.16.0, two discarded warm-up runs
and ten wall-clock samples per command, including process startup:

| Command | Median | Observed range |
|---|---:|---:|
| `blueprint --version` | 94.25 ms | 56.77–150.57 ms |
| `blueprint init --dry-run` in an empty temporary folder | 155.61 ms | 86.39–229.20 ms |

These are small-workload measurements on one host, not release targets or a
large-project performance benchmark. No Rust version was built, so they show
neither a comparative speedup nor the cost of a full scan. Inventory at that
point: 12 CLI JavaScript files including tests (2,786 lines), 28 Python tooling
files (4,604 lines), and five JavaScript session fixture files (145 lines).

## When to revisit

Reconsider a bounded Rust component when a representative project exceeds an
agreed latency or memory budget, a deployment requires a native standalone
binary, or profiling identifies a hot path that simpler changes do not fix.
Define the workload and budget first. Then compare a prototype against current
behavior, including cold/warm time, peak memory, package size, installation,
Unicode paths, update safety and every supported platform. Require output and
functional parity before selecting a migration.

Sources read 2026-12-21:
[Rust target support](https://doc.rust-lang.org/rustc/platform-support.html),
[npm package configuration](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
Repository evidence: [package manifest](../package.json),
[CLI entry point](../cli/blueprint.js), [CI matrix](../.github/workflows/checks.yml).
