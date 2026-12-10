# Opera (`main` is the default branch, `dev-nightly` is the working branch)

Opera is a desktop bench for TikTok, Instagram, and YouTube shorts. Coding agents (Claude, Codex, Cursor, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, and other official ACP agents) drive the work. Blender, through the official Blender MCP, is the free path.

Opera ships on **Windows, Linux, and macOS only**. The shell is **Tauri v2**. The window is the React frontend in `apps/web`. The backend is **Rust** (`crates/*`, `apps/desktop-tauri`). Do not add mobile release builds. `apps/mobile` is leftover source, not a product surface.

Read [README.md](README.md) for what Opera is. The older design notes under `docs/specs/` describe the shell this repo was built from. They are not the product brief.

---

## Core Principles

1. **Zero telemetry & privacy first.** All outbound analytics, PostHog keys, Axiom trace exporters, `expo-observe`, remote agent feedback, and upstream phone-home URLs are permanently stripped. Local diagnostics (`server.trace.ndjson`, redacted local process monitor) stay strictly local. `pnpm run audit:privacy` must pass on every change.
2. **Performance without compromise.** Milestone 2 targets `< 90 MB` idle RSS (excluding OS WebView baseline), `< 40 MB` desktop installers, `< 1.0 s` cold startup, and **zero bundled Node.js runtime** on desktop or in the native `rom` CLI. Avoid sending excess data over WebSockets, continuously repainting CSS animations, or heavy list re-renders.
3. **Remote ready.** Single-origin HTTP/WebSocket (`rom-server`) works locally, over LAN, Tailscale, SSH tunnels, and relays. Keep `packages/contracts` (`WsRpcGroup` using `RpcSerialization.layerJson` over `/ws` + `EnvironmentHttpApi`) wire-compatible between the desktop shell and `apps/web`.
4. **Simple, minimal systems.** Do not preserve complexity just because it already exists, and do not introduce speculative machinery. Understand the real constraint, honor the developer's intent, and build the smallest model that makes the correct behavior unsurprising.
5. **Desktop only.** Tauri v2 targets **Windows, macOS, and Linux**. CI and release workflows build those three desktops. Do not restore Android or iOS release jobs, and do not port `apps/mobile` to Tauri Mobile.
6. **Opera is the product name.** User-facing copy, the window title, the README, and the app id say Opera (`com.lucasram20.opera`). The logo is `assets/logos/opera-logo.png`. Existing code identifiers stay as they are: Rust crates `crates/rom-*`, the `rom` CLI, `~/.rom`, and `rom.json`. Do not rename those in passing. Do not introduce new `t3*` filenames or T3 branding. `t3` / `t3code` tokens stay only where a wire contract, the `@t3tools/*` package scope, or a `statev2.sqlite` migration already requires them.

---

## Upstream Sync & Porting Policy (`pingdotgg/t3code`)

Opera tracks upstream improvements from `pingdotgg/t3code` without pulling in telemetry, Electron, or T3 branding:

- **Automated check:** Run `pnpm run upstream:check` (`scripts/upstream-check.ts`) locally, or inspect the daily GitHub Actions workflow [`.github/workflows/upstream-sync-check.yml`](.github/workflows/upstream-sync-check.yml) which checks `pingdotgg/t3code` against the reviewed baseline in [`docs/upstream-sync.json`](docs/upstream-sync.json) and maintains a rolling `upstream-sync` GitHub issue when new portable improvements land.
- **Zero-telemetry gate:** NEVER port telemetry, analytics, PostHog, Axiom, `ingest.t3.codes`, `expo-observe`, Sentry, remote agent feedback, upstream OTA/analytics endpoints, Ping-only infra/marketing, or upstream legal/support addresses (`security@t3.codes`, `t3.codes`). Every port MUST pass `pnpm run audit:privacy` with 0 violations.
- **Stack translation:**
  - Upstream `packages/{contracts,client-runtime,shared,provider-*,source-control-*,ssh}` fixes port onto the shared TypeScript packages. New user-facing copy says Opera.
  - Upstream `apps/server` and `apps/desktop` improvements go into the Rust backend (`crates/*`) and the Tauri v2 shell (`apps/desktop-tauri`). Do not bring Electron or a bundled Node runtime back.
  - Upstream `apps/web` improvements go into `apps/web`, the frontend the desktop window loads.
  - Skip upstream `apps/mobile` and `apps/mobile-nitro` commits. Opera does not ship a phone app.
- **Advance the ledger:** After reviewing and porting an upstream window, update `lastReviewedCommit` and `lastReviewedRelease` in [`docs/upstream-sync.json`](docs/upstream-sync.json).

---

## Branching & Git Discipline

- **Work on `dev-nightly`** (or a worktree branched from it). `main` is the default branch and the release line.
- **Push this repo to the `opera` remote** (`https://github.com/lucasram20/opera`). `origin` is Romulus. Do not push Opera commits there.
- Never force-push `main`. Do not push `v*` tags from `dev-nightly`. Nightly builds use the `nightly` prerelease or workflow artifacts.
- **Never open a PR** unless the user explicitly asks you to.
- For markdown/docs-only commits, append `[skip ci]` to the commit subject so CI does not re-trigger unnecessarily.
- Conventional commit titles in plain language, e.g. `feat(rom-protocol): implement Effect-RPC JSON frame codec`.

---

## Terminology

- **you** = the agent reading this file (including delegated subagents such as Mistral Vibe).
- **user** = person driving coding agents in Opera.
- **agent** = coding agent running inside Opera.
- Domain terms (environment, project, thread, turn, provider, checkpoint, etc.): [00_glossary.md](docs/internals/00_glossary.md).

---

## The Three Ways to Hurt Yourself

1. **Killing by pattern.** Never `pkill -f`, `pgrep | kill`, or kill a PID matched by a broad name, path, or worktree string. Your own agent process may share this workspace path, and multiple dev servers may be running. Kill only a PID you captured at spawn, or after verifying the exact owning process/cwd.
2. **Writing to the live install.** `~/.rom/userdata` (and legacy `~/.t3/userdata`) holds the live Opera database (`statev2.sqlite`). Reading or copying a fixture out of it is fine; never start a server against it, never open it read-write, and never clean it up.
3. **Baking in origins.** Never set `VITE_HTTP_URL` or `VITE_WS_URL` in dev or production bundles. Serving must remain single-origin so LAN, Tailscale, and remote browsers never break.

---

## Hit Every Surface

Before calling a change done, check every surface that applies:

- **Entry points.** Chat view, Settings, command palette, and keybindings.
- **Clients.** Desktop (**Tauri v2** via `window.desktopBridge`) and the React frontend in `apps/web`. Shared client state lives in `packages/client-runtime`. There is no mobile client to update.
- **Providers.** Every provider adapter needs an explicit decision (ACP v1/v2 including Mistral Vibe, Claude Code, Codex, Cursor, OpenCode, Grok, Antigravity, Kiro, Pi, Muse, fx, `Replay (dev)`).
- **Agents & MCP.** User-triggerable capabilities should be backend service methods reachable via `crates/rom-mcp` tools (`delegate_task`, threads, worktrees, scheduled tasks, etc.), not inline UI handlers.
- **Contracts & Wire Parity.** Any wire change goes in `packages/contracts` **and** `crates/rom-protocol` with golden JSON roundtrip tests so the Rust server, the React frontend, and the Tauri desktop stay in lockstep.
- **Database Compatibility.** `crates/rom-storage` must stay read/write compatible with Milestone 1 `statev2.sqlite` (159-migration schema). Never make destructive schema changes that break in-place upgrades.
- **Reverse states.** Every way in needs a way out and a way to inspect it (snooze/unsnooze, close/reopen, install/remove).
- **Connection modes.** Local, LAN, Tailscale, SSH tunnel, peer links, and multi-environment.
- **Languages.** Update user-facing copy and verify catalogs (`vp run -r i18n:check`). See [14_i18n.md](docs/internals/14_i18n.md).

---

## Subagents & Worktree Hygiene

- When coordinating parallel work in Opera, give each parallel worker `isolation: "worktree"` and disjoint crate/directory ownership.
- Delegated subagents receive **no parent conversation history**: every delegated task brief must include the relevant spec sections, owned files/crates, forbidden paths, interface contracts, and exact verification commands.
- Never poll running subagents in a loop; wait for completion wakeups, verify diffs and test output, and pass the Phase Exit Gate before merging into `dev-nightly`.
- Place extra `git worktree add` checkouts next to this repo (not in `/tmp`) and remove them when merged.
- Keep dev servers and build processes attached to your own shell (never detach via `nohup`/`setsid`/`tmux` unless asked).

---

## Verifying

Always run verification commands and confirm real output before claiming success:

- **Privacy guardrail (required on every phase/push):** `pnpm run audit:privacy` (must scan `apps/`, `packages/`, `native/`, `crates/` including `.rs`, `.toml`, `.astro`, `.ts`, `.tsx`).
- **Rust workspace:**
  - `cargo fmt --all -- --check`
  - `cargo clippy --workspace --all-targets -- -D warnings`
  - `cargo test --workspace` (or targeted `cargo test -p <crate>`)
- **Frontend / TypeScript workspace:**
  - `vp test run <files>` (add `-t "<name>"` for large files)
  - `vp run typecheck`
  - `pnpm --filter @t3tools/web build`
  - `vp run -r i18n:check` when UI copy changes
  - `pnpm run upstream:check` to inspect new portable commits/releases from `pingdotgg/t3code`
- **Avoid unnecessary repo-wide full suites** during fast iteration; run targeted crate/file tests locally and verify full phase gates before pushing to `opera/dev-nightly`.
- Give user-visible frontend changes an integrated pass in a real client (use `Replay (dev)` unless testing a real provider such as Mistral Vibe ACP).

---

## Where Code Lives (`dev-nightly`)

### Target Milestone 2 Architecture

- `crates/rom-protocol` — Effect-RPC JSON wire framing, 268 `WsRpcGroup` schemas, `EnvironmentHttpApi` DTOs, auth scopes, golden fixtures.
- `crates/rom-storage` — `rusqlite` WAL database engine compatible with `statev2.sqlite` (159 migrations).
- `crates/rom-orchestrator` — Pure deterministic `Orchestrator` → atomic `EventSink` → per-thread `EffectWorker`.
- `crates/rom-providers` — `ProviderAdapter` trait, native ACP v1/v2 (Mistral Vibe + Registry), Claude/Codex/Cursor/etc. drivers, offline `model-manifest.json`.
- `crates/rom-mcp` — Built-in MCP Streamable HTTP + stdio bridge exposing Opera toolkits (`delegate_task`, threads, worktrees, preview, device, secrets).
- `crates/rom-vcs` — Async Git, worktrees, `rom.json` (`t3.json` fallback), hidden-ref checkpoints, diffs, forge/issue HTTP clients (`reqwest` rustls).
- `crates/rom-terminal` — Cross-platform PTY (`portable-pty`) + scrollback ring buffer.
- `crates/rom-runtime` — Auth/pairing, keyring, peer links, SSH/Tailscale, cron/workflows, CSP-sandboxed assets, in-process Resource Monitor with CLI redaction, local NDJSON traces, device/speech bridges.
- `crates/rom-server` — `axum` + `tokio-tungstenite` HTTP/WS server (embedded in-process in Tauri or standalone).
- `crates/rom-cli` — Standalone native `rom` CLI (`clap`). The binary name stays `rom`.
- `apps/desktop-tauri` — Tauri v2 shell for Windows, macOS, and Linux. Product name Opera. Installers: NSIS, deb, rpm, and dmg.
- `apps/web` — React frontend the desktop window loads.

### Shared & Preserved Packages

- `packages/contracts` — Canonical Effect/Schema wire contracts (`WsRpcGroup`, `DesktopBridge`, `EnvironmentHttpApi`).
- `packages/client-runtime` — Connection and domain state shared by the web frontend and the desktop shell.
- `packages/shared` — Shared runtime utilities (subpath exports, no barrel).
- `apps/mobile` — Not shipped. Do not add it back to CI or release workflows.
- `native/` — Existing Rust/C/Swift native helpers (`resource-monitor`, `hyprland-snap-shot`, `kde-snap-shot`, `browser-secret`, `apple-speech`, `libghostty-vt`).
- `scripts/upstream-check.ts` + `docs/upstream-sync.json` — Automated zero-telemetry upstream monitor for `pingdotgg/t3code`.
- Retired Milestone 1 Electron/Node apps (`apps/desktop`, `apps/server`, `apps/web`) are archived on `origin/legacy/v0.1-electron-main`.

### Internal Docs by Area

Read the matching doc before changing code in that area:

| Area                                         | Read first                                                                                                                   |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Historical shell design (not the product brief) | [2026-12-04-romulus-milestone2-design.md](docs/specs/2026-12-04-romulus-milestone2-design.md)                                |
| Architecture & orchestration invariants      | [00_glossary.md](docs/internals/00_glossary.md), [01_architecture.md](docs/internals/01_architecture.md)                     |
| Providers & ACP                              | [03_providers.md](docs/internals/03_providers.md)                                                                            |
| Auth, MCP, guest links, assets, security     | [04_environment-auth.md](docs/internals/04_environment-auth.md), [SECURITY.md](SECURITY.md)                                  |
| Remote routes, peer links, previews          | [05_remote.md](docs/internals/05_remote.md)                                                                                  |
| Rom Connect & relay                          | [06_rom-connect.md](docs/internals/06_rom-connect.md)                                                                        |
| Updates & crash recovery                     | [07_server-updates.md](docs/internals/07_server-updates.md)                                                                  |
| Privacy & local observability                | [08_product-analytics.md](docs/internals/08_product-analytics.md)                                                            |
| Client connection & sync runtime             | [09_connection-runtime.md](docs/internals/09_connection-runtime.md)                                                          |
| Web UI primitives, styles & React Compiler   | [10_web-ui.md](docs/internals/10_web-ui.md)                                                                                  |
| Retired mobile notes (do not extend)         | [11_mobile-layout.md](docs/internals/11_mobile-layout.md), [12_mobile-navigation.md](docs/internals/12_mobile-navigation.md) |
| Translations & UI copy                       | [14_i18n.md](docs/internals/14_i18n.md)                                                                                      |
| Writing & reviewing tests                    | [15_testing.md](docs/internals/15_testing.md)                                                                                |
| Wire budgets & performance regressions       | [16_performance-regressions.md](docs/internals/16_performance-regressions.md)                                                |

---

## Taste

- **Pure core, isolated adapters.** Never put external I/O inside `rom-orchestrator` command decisions or inside SQLite transactions.
- **Rust discipline.** Use `edition = "2024"`, typed errors (`thiserror`), `rustls` over OpenSSL, structured `tracing`, and zero `.unwrap()`/`.expect()` on external or wire inputs. Keep `cargo clippy --workspace -- -D warnings` clean.
- **Tauri security.** Declare minimal permissions in `src-tauri/capabilities/`; never expose unrestricted shell execution to the WebView; keep `rom-server` authoritative for `CLIENT_GUARDED_RPC_SCOPES`.
- **Frontend discipline.** `components/ui` exports own their look (`shadcn/no-restyle`); prefer inferred types over annotations (`any` is the enemy); no continuously repainting CSS animations; React effects only synchronize with external systems (state why with `// oxlint-disable-next-line t3code/no-unreasoned-state-sync -- <why>`).
- **Comments.** Default to no comment; write one only for a non-obvious constraint, external quirk, or invariant (1–4 lines max).
- **Licensing & branding.** Keep the MIT `LICENSE`, including the T3 Tools, Romulus contributor, and Opera contributor copyright lines. The product name is Opera. The mark is `assets/logos/opera-logo.png`. The app id is `com.lucasram20.opera`.
- If a rule here conflicts with the task in front of you, call it out clearly and get user sign-off before breaking it.
