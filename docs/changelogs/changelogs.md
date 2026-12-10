# Opera Changelog

All notable changes to **Opera** (the desktop video studio bench for TikTok, Instagram Reels, and YouTube Shorts powered by ACP coding agents and Blender MCP) are documented in this file.

## Opera `v0.1.3` — Higgsfield-Inspired Cinema Studio UI, Isolated Opera Data Directory, Embedded Blender Skill & Interactive Update Installer

- **Higgsfield-Inspired Cinema Studio Deck (`apps/web/src/components/studio/`):**
  - Redesigned `OperaStudioBench` into a compact monochrome obsidian cinema deck (~196px tall so it never clips above the composer) featuring visual darkroom storyboard thumbnails (`ShotVisualPreview`), segmented `Blender 3D` / `Story & Code` tabs, `9:16` / `16:9` aspect and `3s / 5s / 15s / 45s` duration pills, and a single-row 6-step `finn-x-blender-mcp` pipeline bar.
  - Upgraded the right floating card into the **Director Deck** (`StudioInspectorCard`) with live `Blender` / `MCP` / `Skill` readiness pills, interactive **Camera Move** (`Slow Push-In`, `30° Orbit`, `Parallax Drift`, `Top-Down Slide`, `Macro Focus`, `Micro Drift`) and **Lighting Mood** (`Key + Rim + Haze`, `Practical Warm`, `Noir Contrast`, `Neon Night`) controls that inject directly into `/finn-x-blender-mcp` prompts, and recent renders opening the **Stage Monitor**.
  - Removed **Dev Mode** across all surfaces (`StudioContextStrip`, `StudioInspectorCard`, `SidebarChrome`, `ChatView`) so Opera is purely a Video Studio Bench for ACP coding agents.
- **Isolated Opera App Data (`apps/desktop-tauri`):**
  - Switched desktop `state_dir` from `~/.rom/userdata` to `~/.opera/userdata` (`OPERA_HOME`), completely isolating Opera's projects, threads, and SQLite database from Romulus.
  - Replaced legacy Romulus NSIS upgrade hooks (`nsis/hooks.nsh`) with Opera-only hooks preserving `$PROFILE\.opera\userdata\statev2.sqlite`.
- **Embedded `finn-x-blender-mcp` Skill (`crates/rom-server`):**
  - Compiled `skills/blender/SKILL.md` directly into `rom-server` (`studio.rs`) so installed Opera desktop builds automatically publish and detect `finn-x-blender-mcp` without needing a repository checkout on disk.
- **Interactive Windows Setup Updater Fix (`apps/desktop-tauri`):**
  - Fixed `execute_platform_install` in `updater.rs` by removing the conflicting `CREATE_NO_WINDOW | DETACHED_PROCESS` Win32 flag combination and removing silent `/UPDATE /P /R` suppression so clicking **Restart & Update** cleanly exits Opera and visibly launches the interactive `Opera-Setup-<version>-x64.exe` installer wizard.
- **Kiro CLI V3 ACP & Dynamic Live Discovery (`crates/rom-providers`, `crates/rom-server`):**
  - Removed all hardcoded Kiro models and options: `KiroDriver` now dynamically detects the installed `kiro-cli` binary, version, auth (`kiro-cli whoami --format json`), live account models (`kiro-cli chat --list-models --format json`), and live ACP v3 config options (`_kiro/config/template`).
  - Removed the invalid `--autopilot` v2 CLI flag from `kiro-cli acp --agent-engine=v3 --auth-method=cli` and configured `autopilot`, `mode`, `model`, and `effortLevel` via ACP `session/set_config_option` after `session/new`, while hardening `AcpLiteParser` against inbound server-to-client requests (e.g. `_kiro/terminal/shell_type`) and config-option acks.
- **Official ACP Registry Search & Preparation (`crates/rom-providers`, `crates/rom-server`):**
  - Implemented `rom-providers::acp::registry` fetching and caching the official Agent Client Protocol registry (`cdn.agentclientprotocol.com/registry/v1/latest/registry.json`) and returning wire-exact `AcpRegistrySearchResult` / `AcpRegistryPrepareResult` payloads, fixing `Missing key at ["value"]["agents"][0]["id"]` in Add Provider.
- **Opera Config & Repository Naming:**
  - Renamed `rom.json` → `opera.json` (with `rom.json` / `t3.json` compatibility fallback in `rom-vcs` and `rom-server`), renamed Linux AppStream metadata to `com.lucasram20.opera.metainfo.xml`, and removed mobile Kotlin/Swift, Vercel, and CodeRabbit files.

---

## Opera `v0.1.2` — Cinema Darkroom Studio Bench, Opera Branding, Stage Monitor & Live Blender Bridge

- **Opera Cinema Darkroom Studio UI (`apps/web/src/components/studio/`):**
  - Replaced the static placeholder panel with the interactive **Blender Studio Bench** (`OperaStudioBench`) wired directly to `finn-x-blender-mcp` while keeping the Obsidian-Prism dark matrix background and `ChatComposer` (with `ComposerPrismRim` and mascot) untouched.
  - Added format presets (`Reel 9:16`, `Short 9:16`, `Clip 9:16`, `Cinematic 16:9`, `Widget 3s`), live `2160×3840` / `3840×2160` aspect switching, 12 curated shot recipes across **Blender 3D Shots** (`§ G02`–`§ G09`) and **Story & Coded** (`Ricks Clips § S`, `Roblox § W08/W06`, `Minecraft § W04`, `Kurzgesagt / Infographics § W02/W01`), and the 6-step pipeline rail (`Tools → Reference → Brief → Build → 4K Still → Render`) that injects structured `/finn-x-blender-mcp` prompts into the active draft.
  - Added **Studio / Dev Mode** (`StudioContextStrip`, `StudioInspectorCard`, and sidebar utility toggle): Studio Mode is the default video production workspace (live Blender MCP readiness, active shot spec, recent rendered shots), while Dev Mode restores Git branches, worktrees, diffs, PRs, Issues, and editor launchers in one click.
  - Added the right-panel **Stage Monitor** (`StudioStagePanel`, `"studio"` right-panel surface) to inspect 4K test stills (with side-by-side comparison), play rendered MP4 videos, and send one-click still/render directives back into the composer.
- **Opera Branding Across All Surfaces (`apps/web`):**
  - Replaced the legacy Romulus pixel-mask mark in the sidebar brand (`SidebarChrome.tsx`) and standalone pages (`standalone-page.tsx`) with the Opera cat logo (`/opera-logo.png` via `OperaLogo`), and updated `RomWordmark.tsx` to a matching minimalist monochrome Opera cat silhouette.
- **Read-Only Rust Studio Bridge (`crates/rom-server`):**
  - Added authenticated read-only endpoints in `crates/rom-server/src/studio.rs` and `http/endpoints.rs`:
    - `GET /api/studio/status` — detects local Blender, `blender-mcp`, published `finn-x-blender-mcp` skill, and output directory.
    - `GET /api/studio/shots` — lists recent shot directories containing `.blend`, `stills/`, `frames/`, or rendered `.mp4`/`.webm` files.
    - `GET /api/studio/media/{shot}/{kind}/{file}` — streams stills, frames, and videos with strict path-traversal protection and HTTP byte-range support.
- **Documentation Cleanup (`docs/`):**
  - Removed legacy Romulus milestone specs, retired mobile docs, and Romulus-only skills; replaced `docs/changelogs/changelogs.md`, `docs/README.md`, and `docs/specs/` with Opera documentation.

---

## Opera `v0.1.1` — Blender MCP Injection & Embedded `finn-x-blender-mcp` Skill

- Embedded the full `finn-x-blender-mcp` skill at `skills/blender/SKILL.md` and `.agents/skills/finn-x-blender-mcp/SKILL.md` and automatically published it into local agent skill directories on startup (`crates/rom-server/src/studio.rs`).
- Automatically injected the local `blender-mcp` MCP server (with `BLENDER_PATH` discovery) into ACP agent sessions when installed.
- Added the initial Opera studio empty-thread filmstrip and Tauri v2 desktop version `0.1.1`.

---

## Opera `v0.1.0` — Initial Opera Desktop Bench

- Started Opera as a dedicated Windows, macOS, and Linux Tauri v2 desktop bench built on the Rust backend, SQLite state engine, React web shell, and official ACP agent integrations (Claude, Codex, Cursor, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, and registry ACP agents).
- Configured desktop-only NSIS, DMG, `.deb`, and `.rpm` release workflows with zero telemetry (`pnpm run audit:privacy`).
