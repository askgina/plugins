# askgina/plugins

**What this is:** the Apache-2.0 workspace for the Ask Gina programmatic
client (a TypeScript SDK and a Bun CLI), the listed plugin (a portable core
plus host adapters), and the eval runner package that the release checks
import. It does not log you in: SDK and CLI callers bring their own token (see
below).

**Evals moved.** The public leaderboard, published results, run records, and
eval development now live in [askgina/evals](https://github.com/askgina/evals)
(site: [evals.askgina.ai](https://evals.askgina.ai)). See
[Evals moved to askgina/evals](#evals-moved-to-askginaevals).

Production Gina MCP is at `https://askgina.ai/ai/gina/mcp`. SDK and CLI callers
supply an externally acquired Gina bearer token with `tools:read`; neither client
implements login or OAuth authentication. See
[authentication](https://docs.askgina.ai/agents/authentication) and
[Agent Setup](https://askgina.ai/agent-setup) to obtain a read-only token.

New here? Start with [Start here](#start-here), which routes you by goal. The
[Reference](#reference) below it is for people changing the build or the lint
setup.

## Start here

### Pick your goal

| I want to...                                                                    | Go to                                                                                                                                 |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Call Gina from TypeScript code                                                  | [`packages/sdk/README.md`](packages/sdk/README.md)                                                                                    |
| Call Gina from a terminal                                                       | [`packages/cli/README.md`](packages/cli/README.md)                                                                                    |
| Use the shared catalog and protocol types                                       | [`packages/contracts/README.md`](packages/contracts/README.md)                                                                        |
| Install the plugin in a host (Antigravity, Cursor, Grok Bot, Devin, and others) | [`plugins/ask-gina/README.md`](plugins/ask-gina/README.md#install)                                                                    |
| Connect ChatGPT, Claude, Codex, or another client                               | Public [Connect guides](https://docs.askgina.ai/connect/index)                                                                        |
| Run the eval runner kept here for release checks                                | [`packages/evals/README.md`](packages/evals/README.md#start-here). Start with replay: it makes no network calls and needs no secrets. |
| Change evals, results, or the leaderboard                                       | [askgina/evals](https://github.com/askgina/evals). See [Evals moved to askgina/evals](#evals-moved-to-askginaevals).                  |
| Contribute a change                                                             | [`ai_docs/contributing.md`](ai_docs/contributing.md), then the loop below                                                             |
| Edit the public docs site                                                       | `docs/` is the Mintlify source; authoring rules are in [`ai_docs/docs/authoring.md`](ai_docs/docs/authoring.md)                       |

Antigravity installs local plugin directories with `agy plugin install`. The
[Antigravity connect guide](https://docs.askgina.ai/connect/antigravity) covers
research, Spot, Perps and Predictions, their OAuth scopes, and confirmation for
venue writes. This source-install route does not imply a Marketplace listing.

### Contributor loop

You need Bun 1.4.x (the root `packageManager` is `bun@1.4.0`). From the
repository root:

```sh
bun install --frozen-lockfile
bun run fmt:check
bun run lint
bun run check
bun run test
bun run check:target-conformance
bun run artifacts
bun run verify:artifacts
bun run check:public-boundary
```

This is the list [`ai_docs/contributing.md`](ai_docs/contributing.md) asks you
to run before proposing a change. Pull-request CI runs these and a few more
gates (see [What CI runs](#what-ci-runs) in Reference). `main` has no protected
required checks, so CI does not gate merge or publish packages.

Things that surprise people:

- **Edit skills in one place.** Canonical skill source lives only under
  `plugins/ask-gina/skills/`. Host skill trees are generated at pack time and
  must not be committed.
- **`bun run check` is more than lint.** It also runs the TypeScript compiler,
  the TypeScript import check, the skills index check, and the manifests check.
- **Docs changes have their own checks.** If you touch `docs/` or `tools/docs/`,
  also run `bun run docs:test` and `bun run docs:check`. Releasing a user-facing
  feature adds the steps in
  [`ai_docs/release-docs-checklist.md`](ai_docs/release-docs-checklist.md).
- **Fix Effect diagnostics at the source.** Don't suppress them or add
  baselines. The one exception is `nodeBuiltinImport` on the two synchronous
  SHA-256 helpers (`packages/contracts/src/sha256.ts` and
  `packages/evals/src/canonical-json.ts`): Effect `Crypto` is asynchronous, and
  schema filters and streamed file hashes need a synchronous digest. Import
  `sha256Hex` from those helpers instead of `node:crypto`.

### Map of the repository

| Path                 | What lives there                                                                                                     |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `packages/contracts` | `@askgina/contracts`: public catalog, protocol literals, receipt schemas.                                            |
| `packages/sdk`       | `@askgina/sdk`: TypeScript client.                                                                                   |
| `packages/cli`       | `@askgina/cli`: the compiled `ask-gina` Bun binary.                                                                  |
| `packages/evals`     | `@askgina/evals`: replay, live runners, grading, sanitization, public export. Kept for the release checks only.      |
| `plugins/ask-gina`   | `@askgina/plugin-core`: canonical plugin inputs (manifest, skills, eval cases, targets) and the Devin install notes. |
| `tools/`             | Build, pack, verify, and boundary-check scripts; docs check.                                                         |
| `docs/`              | Public Mintlify docs source.                                                                                         |
| `ai_docs/`           | Internal engineering docs: contributing, architecture, security, docs authoring.                                     |
| `scripts/`           | Helper that applies the Effect TSGo patch.                                                                           |
| `specs/`             | Design plans.                                                                                                        |

---

# Reference

## Packages and runtimes

- `@askgina/contracts`: public catalog, protocol literals, and receipt schemas;
  root-only ESM for Node >=24 and Bun >=1.4
- `@askgina/sdk`: TypeScript client; root-only ESM for Node >=24 and Bun >=1.4
- `@askgina/cli`: compiled Bun `ask-gina` binary; Bun 1.4.x only
- `@askgina/plugin-core`: host-specific plugin core and loaders, in
  `plugins/ask-gina`
- `@askgina/evals`: compiled hermetic/live eval tools, shared contracts,
  adapters, replay, grading, and sanitization; Bun 1.4.x only

The contracts and SDK packages have no CommonJS, browser, edge, or subpath entrypoints.

## Commands

Root scripts from `package.json`, grouped by purpose:

```sh
# Setup and quality
bun install --frozen-lockfile
bun run audit
bun run fmt:check
bun run lint
bun run check                 # quality: vp check, tsc, check:typescript-imports, skills:index:check, manifests:check
bun run typecheck
bun run test
bun run check:typescript-imports
bun run check:target-conformance
bun run effect-tsgo:diagnostics

# Packaging and verification
bun run build
bun run artifacts
bun run verify:artifacts
bun run verify:packages
bun run verify:targets
bun run smoke:install
bun run check:public-boundary
bun run check:marketplace:codex

# Eval runner (packages/evals)
bun run eval:replay
bun run eval:responses
bun run eval:codex
bun run eval:openrouter
bun run eval:claude
bun run eval:omp
bun run eval:export-public

# Docs
bun run docs:check
bun run docs:test
```

## What CI runs

Pull-request CI (`.github/workflows/ci.yml`) runs, in order:

```sh
bun install --frozen-lockfile
bun run audit
bun run fmt:check
bun run lint
bun run check
bun run test
bun run check:target-conformance
bun run artifacts
bun run verify:artifacts
bun run smoke:install
bun run check:public-boundary
```

It then smokes the Codex marketplace with a pinned Codex CLI at the published
revision. The docs workflow (`.github/workflows/docs.yml`) runs on pull requests
that touch `docs/`, `tools/docs/`, the plugin skills or `.mcp.json`, or the
contracts entry point: it runs the docs check, skills catalog and sweep comparison
tests (`bun run docs:test`) and `node tools/docs/check.mjs --external`.

## Evals moved to askgina/evals

The public leaderboard app, published results and transcripts, eval run
records, the regrade and result-projection tools, and the manual live-eval
workflow moved to [askgina/evals](https://github.com/askgina/evals). The site
[evals.askgina.ai](https://evals.askgina.ai) deploys from `apps/evals` in that
repository. Do new eval work there.

`packages/evals` stays in this repository only because the release checks
import it: `tools/pack-artifacts.ts` and `tools/verify-artifacts.ts` run the
hermetic replay and write and verify the `evals` receipt and the
`@askgina/evals` package archive, `tools/check-public-boundary.ts` uses its
sanitization rules, and CI's Codex marketplace smoke runs its compiled
`check-codex-marketplace` binary. Change it here only when one of those checks
needs it.

## Lint configuration

The root `vite.config.ts` spreads the `@effect/tsgo` recommended Oxlint preset
with type-aware linting and type checking on. One override turns off the
Node-specific Effect rules for the standalone docs scripts under
`tools/docs/**/*.mjs`. `bun run lint` checks the whole workspace, and
`bun run check` includes lint. Add further rules under `lint.rules`, spreading
`effectTsgoRecommended.rules` first, or in a scoped `lint.overrides` entry.

## Artifacts

`bun run artifacts` builds the five package outputs with `vp pack`; the
custom packer then creates five package tarballs, six complete host archives, one
four-skill candidate archive, and contract, package, target, and eval receipts
under ignored `dist/`. `bun run verify:artifacts` performs clean
tarball installs and runtime checks. Nothing here publishes, releases, deploys,
submits, or calls production during pull-request CI.

## Eval runners

Live eval runners are `bun run eval:responses`, `eval:codex`, `eval:openrouter`,
`eval:claude`, and `eval:omp`; hermetic replay is `eval:replay`. Credentials,
flags, what each runner can and cannot prove, capture, and publication rules
are in [`packages/evals/README.md`](packages/evals/README.md).

One detail the evals README does not name: OpenRouter's `--server-url` accepts
exactly `https://askgina.ai/ai/gina/mcp` (the default) or
`https://alpha.askgina.ai/ai/gina/mcp`. Any other URL, trailing slashes, and
venue MCP endpoints are rejected. OMP native mode's synthetic stored-credential
smoke is not a real OAuth or subscription authentication test.
