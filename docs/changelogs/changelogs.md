# Opera Changelog

All notable changes to **Opera** (the desktop video studio bench for TikTok, Instagram Reels, and YouTube Shorts powered by ACP coding agents and Blender MCP) are documented in this file.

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
