# Security design review

Use when a change crosses a trust boundary: identity, authorization, shared
data, uploads, external requests, webhooks, privileged actions or model tools.
For a small change, keep the review in its spec; otherwise use the architecture
and plan. Review only applicable boundaries and explain the impact of missing
sources. Do not add a security product merely to complete a checklist.

## Contract before implementation

Identify assets, actors, entry points and where trust changes. For each
consequential operation, specify who may act on which resource, the server-side
enforcement point, denied behavior and the test that observes it. Include other
users or tenants and unauthenticated callers where applicable. A hidden button,
random identifier or client-side filter is not an authorization check.

Trace user-controlled data into rendering, storage, file access and external
services. Record validation, safe handling, failure behavior and ownership.
For uploads and outbound requests, name the allowed resources and limits.
For retries, background work and webhooks, specify identity, replay handling,
idempotency and partial completion as applicable.

Use established security libraries and platform facilities for authentication,
sessions and protection of data. Specify secret references, retention, deletion
and redacted diagnostics; never copy secret values into specs or reports.
Record dependency provenance and how maintained versions and advisories are
checked. Treat retrieved content and model output as untrusted inputs, with
explicit limits on tool actions and persisted memory.

Connect these controls to requirement IDs and acceptance checks. Keep a threat
or concern separate from a confirmed implementation finding. A design can
require tenant isolation before code exists; it cannot claim the code enforces it.

## Independent findings, with evidence

Give a fresh reviewer the affected specs and source versions, question,
authorized paths, context boundary and expected result. Follow
[independent design review](design-review.md): no builder conversation or other
reviewers' initial reports. Fresh context does not establish OS isolation.

For each candidate finding:

1. Cite the exact requirement, interface or source location and preconditions.
2. Trace the relevant path, including callers and existing defenses. A
   suspicious pattern alone does not establish reachability or impact.
3. Independently challenge the claim: could an existing control disprove it?
   Record evidence, uncertainty and severity based on the affected behavior.
4. Record the disposition, owner, proposed correction and regression check.
   Merge duplicate root causes without discarding distinct affected paths.

An additional judge is useful for disputed or high-impact findings, not a
mandatory extra model call for every task. Agreement is not runtime proof.
Keep design concerns, source-supported findings, runtime-verified findings,
contested claims and untested paths distinct. A partial review never means clean.

## Optional implementation analysis

OpenHack can be a separately installed source-analysis companion. Read its
actual version and instructions, check capabilities and agree the source scope,
provider/data boundary, time/cost limits and report location before execution.
Blueprint's plan or a package's presence does not authorize a scan.

Source inspection and active testing are separate scopes. No active request,
project execution, generated proof or exploit runs as part of this design
review. Active testing needs explicit authorization naming the environment,
targets, accounts, allowed actions and stop conditions. Never infer that scope
from a reference URL or silently move a test from staging to production.

Normalize accepted external findings to the spec's criteria, source revision,
coverage, evidence type, severity and unresolved limitations. Tool success or
the absence of findings is not a security guarantee. A fix is verified only
after the relevant regression and authorized retest actually run. Keep proof
material unexecuted unless its separate execution was authorized.

Sources informing the review structure: [OpenHack](https://github.com/openhackai/OpenHack)
and [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/).
OpenHack is an optional external application under its own license. Blueprint
bundles none of its code, prompts or testing runtime.
