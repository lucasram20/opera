# Opera v0.1.2 Studio Bench UI & Blender Bridge Design Spec

**Date:** 2026-12-10  
**Target Version:** `0.1.2`  
**Branch:** `dev-nightly` (release from `main` after CI passes on `dev-nightly`)  
**Approach:** Mode-Switched Studio Shell (`Studio / Dev` mode) + Dedicated `studio/` Frontend Module + Read-Only Rust Studio HTTP Bridge

---

## 1. Product Goal & Hard Constraints

Opera is a desktop video-creation studio bench for TikTok, Instagram Reels, and YouTube Shorts powered by ACP coding agents (Claude, Codex, Cursor, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, etc.) driving Blender through the official Blender MCP and the embedded `finn-x-blender-mcp` skill (`skills/blender/SKILL.md` / `.agents/skills/finn-x-blender-mcp/SKILL.md`).

### Non-Negotiable Constraints

1. **Preserve background & composer:** The Obsidian-Prism dark matrix background theme and `ChatComposer` (input surface, `ComposerPrismRim`, model/ACP selector, voice, attachments, pet mascot) stay completely unchanged.
2. **Preserve ACP & Dev tooling via mode toggle:** Romulus's ACP protocol plumbing and coding-IDE controls (`BranchToolbar`, `ThreadDetailsPanel` with `Open in Cursor` / git actions, PRs, Issues, Diffs) remain intact and accessible whenever the user toggles **Dev Mode**. The app defaults to **Studio Mode**.
3. **Opera brand mark everywhere:** Replace the legacy Romulus pixel-mask mark (`RomWordmark.tsx` / `T3Wordmark`) with the Opera cat mark (`public/opera-logo.png` for full brand chrome and a matching monochrome Opera cat silhouette SVG for compact icon slots).
4. **Zero telemetry & privacy first:** All new Rust and TypeScript code stays strictly local; `pnpm run audit:privacy` must pass with 0 violations.
5. **Single-origin & remote-ready:** Never hardcode origins (`VITE_HTTP_URL` / `VITE_WS_URL`). All `/api/studio/*` calls resolve dynamically from the active environment base URL or `window.location.origin`.
6. **Frontend & React Compiler hygiene:**
   - Every file under `apps/web/src` must pass `reactCompilerCoverage.test.ts` (zero `useMemo` / `useCallback`, no unreasoned `useEffect` state sync).
   - No restyling `components/ui` primitives (`shadcn/no-restyle`).
   - Zero continuously repainting CSS animations.
   - No eyebrows/kickers above headings, no nested cards, no emoji/unicode icons (Lucide icons only), tabular monospace reserved for real studio data (timecode, resolution, FPS, section IDs).
   - All user-facing copy wrapped with `gt-react` (`<T>` / `useGT`) and verified with `vp run -r i18n:check`.

---

## 2. Architecture Overview

### 2.1 Rust Read-Only Studio Bridge (`crates/rom-server`)

Extend `crates/rom-server/src/studio.rs` and mount 3 read-only authenticated routes on `endpoints_router()` in `crates/rom-server/src/http/endpoints.rs`:

1. **`GET /api/studio/status`** (`AuthEnvironmentScope::OrchestrationRead`)
   - Returns:
     ```json
     {
       "blenderInstalled": true,
       "blenderPath": "G:\\Apps\\Blender Foundation\\blender.exe",
       "blenderMcpInstalled": true,
       "blenderMcpPath": "C:\\Users\\...\\.local\\bin\\blender-mcp.exe",
       "skillPublished": true,
       "skillPath": "...",
       "outputRoot": "C:\\Users\\...\\Downloads"
     }
     ```
   - Uses existing resolution logic in `studio.rs` (`resolve_blender_executable`, `resolve_blender_mcp_command`, `blender_skill_source`) plus `resolve_output_root()` (`OPERA_STUDIO_OUTPUT_DIR` env override or `dirs::download_dir()`).

2. **`GET /api/studio/shots`** (`AuthEnvironmentScope::OrchestrationRead`)
   - Read-only scan of `outputRoot` (non-recursive 1-level scan of immediate subdirectories, bounded to 30 most recently modified shot folders).
   - A directory qualifies as a shot folder if it contains at least one `.blend` file, a `stills/` folder with images, a `frames/` folder with frames, or an `.mp4` / `.mov` / `.webm` video file.
   - Returns:
     ```json
     {
       "outputRoot": "...",
       "shots": [
         {
           "name": "vintage-pocket-watch",
           "modifiedAtMs": 1796912400000,
           "hasBlend": true,
           "blendFile": "vintage-pocket-watch.blend",
           "frameCount": 120,
           "stills": ["hero_still_01.png"],
           "videos": ["vintage-pocket-watch_4K.mp4"]
         }
       ]
     }
     ```

3. **`GET /api/studio/media/{shot}/{kind}/{file}`** (`AuthEnvironmentScope::OrchestrationRead`)
   - Streams a still image or rendered video file from `outputRoot/{shot}` safely.
   - Path-safety validation:
     - `shot` and `file` must be clean single path segments (no `..`, `/`, `\`, NUL, or drive prefix).
     - `kind` must be one of `"stills"` (`<shot>/stills/<file>`), `"frames"` (`<shot>/frames/<file>`), or `"video"` (`<shot>/<file>`).
     - Extension allowlist: `png`, `jpg`, `jpeg`, `webp` for `stills`/`frames`; `mp4`, `webm` for `video`.
     - Canonicalizes resolved path and confirms `.starts_with(canonical_output_root)`.
   - Sets proper `Content-Type`, `Cache-Control: private, max-age=30`, and `X-Content-Type-Options: nosniff`. Supports single-range `Range: bytes=start-end` responses (`206 Partial Content` + `Accept-Ranges: bytes`) for HTML5 `<video>` scrubbing.

### 2.2 Frontend Studio Module (`apps/web/src/components/studio/`)

| File                      | Responsibility                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OperaLogo.tsx`           | Full Opera brand mark (`/opera-logo.png`) with crisp sizing/alt props for sidebar and standalone pages.                                                                                                                                                                                                                                                               |
| `studioStore.ts`          | Persistent Zustand store (`opera:studio:v1`) for `workspaceMode` (`"studio" \| "dev"`), `formatId`, `aspect`, `recipeCategory`, `selectedRecipeId`, `activeStage`, `selectedShotName`.                                                                                                                                                                                |
| `studioRecipes.ts`        | Canonical `finn-x-blender-mcp` catalog: 5 formats (`Reel`, `Short`, `Clip`, `Cinematic`, `Widget`), 12 shot recipes across `blender3d` (`§G02`–`§G09`) and `storyCoded` (`§S/W05`, `§W08/W06/W07`, `§W04`, `§W02/W01/W09/W03`), 6 pipeline stages (`Tools → Reference → Brief → Build → 4K Still → Render`), and deterministic `/finn-x-blender-mcp` prompt builders. |
| `studioApi.ts`            | Single-origin + Tauri desktop authenticated client for `/api/studio/status`, `/api/studio/shots`, and media URLs (using `readDesktopPrimaryBearerToken()` + `getLocalEnvironmentBootstraps()` with graceful fallback to `window.location.origin` and silent 404 degradation).                                                                                         |
| `useStudioData.ts`        | Lightweight React hook polling/fetching studio status and shot library on mount and manual refresh (respecting React Compiler rules).                                                                                                                                                                                                                                 |
| `OperaStudioBench.tsx`    | Cinema Darkroom center bench replacing `OperaBenchPanel`: Format & Spec strip, tabbed `finn-x-blender-mcp` Recipe Deck, 6-step Pipeline Filmstrip with timecode ruler, and one-click "Load into prompt" / stage action injection via `useComposerDraftStore`.                                                                                                         |
| `StudioContextStrip.tsx`  | Replaces `BranchToolbar` below the composer in Studio Mode: live Blender MCP status dot, active format/resolution/FPS chip, output folder readout, Stage Monitor button, `Studio / Dev` mode switch, and trailing `ComposerContextPermissions`.                                                                                                                       |
| `StudioInspectorCard.tsx` | Replaces `ThreadDetailsPanel` in Studio Mode: translucent Cinema Darkroom inspector showing Blender & MCP & skill status, active shot spec, and recent rendered stills/MP4 takes that open in the Stage Monitor.                                                                                                                                                      |
| `StudioStagePanel.tsx`    | Right-panel `"studio"` surface (Stage Monitor): 4K still viewer with optional reference-vs-still side-by-side comparison, HTML5 MP4 playback, shot selector, and quick prompt actions ("Approve still & start render", "Request lighting/camera revision").                                                                                                           |

### 2.3 Shell Integration Points

1. **Branding (`RomWordmark.tsx`, `SidebarChrome.tsx`, `standalone-page.tsx`):**
   - `SidebarChrome.tsx` and `standalone-page.tsx` render `<OperaLogo />` (`/opera-logo.png`) next to `Opera`.
   - `RomWordmark.tsx` (`T3Wordmark`) switches its SVG path from the Romulus pixel-mask to a crisp minimalist Opera cat silhouette so icon slots (`TimelineToolActivityIcon`, `V2LifecycleRow`) match Opera's identity.
2. **Hero & Empty State (`DraftHeroHeadline.tsx`, `DraftHeroProjectHeading.tsx`, `MessagesTimeline.tsx`, `WelcomePage.tsx`, `OperaBenchPanel.tsx`):**
   - `OperaBenchPanel.tsx` delegates cleanly to `OperaStudioBench` (accepting optional `draftId` / `composerTarget` so it injects directly into the active draft).
   - Studio-mode heading copy reads _"What are we directing?"_ / _"Directing in {project}"_ (or keeps coding copy when in Dev Mode).
3. **Chat Canvas (`ChatView.tsx`, `rightPanelStore.ts`, `RightPanelSurfaceContent.tsx`):**
   - Below composer: renders `<StudioContextStrip>` when `workspaceMode === "studio"`, or `<BranchToolbar>` when `workspaceMode === "dev"`.
   - Right floating details card: renders `<StudioInspectorCard>` when `workspaceMode === "studio"`, or `<ThreadDetailsPanel>` when `workspaceMode === "dev"`.
   - Adds `"studio"` to `RIGHT_PANEL_KINDS` and `RightPanelSurface` (`{ id: "studio"; kind: "studio"; shotName?: string }`) and wires `<StudioStagePanel>` inside `RightPanelSurfaceContent.tsx`.
4. **Sidebar (`SidebarChrome.tsx`, `Sidebar.tsx`):**
   - In Studio Mode, hides coding-specific PR/Issue navigation links in the sidebar footer/rail (visible again in Dev Mode) and adds a compact Studio/Dev mode indicator.
5. **Version `0.1.2` Bump:**
   - Update version from `0.1.1` to `0.1.2` in:
     - `Cargo.toml`
     - `apps/desktop-tauri/package.json`
     - `apps/desktop-tauri/src-tauri/Cargo.toml`
     - `apps/desktop-tauri/src-tauri/tauri.conf.json`
     - `apps/web/package.json`

---

## 3. Error Handling & Graceful Degradation

- **Missing Blender or `blender-mcp`:** Displays clear amber warning state in `StudioInspectorCard` and `StudioContextStrip` naming the missing binary, while keeping all `finn-x-blender-mcp` script and coded-animation recipes fully usable.
- **Unreachable / Older Remote Server (404/network error):** `studioApi.ts` treats 404/failure as `available: false` with zero toast spam; studio controls and prompt injection still work 100% client-side.
- **Non-empty Composer Draft:** Injecting a recipe or stage prompt appends/prepends cleanly if the user already wrote notes, never silently deleting user text.
- **Media Streaming Failures:** `StudioStagePanel` renders explicit empty/loading/error states with a retry button.

---

## 4. Verification & Release Gate

1. **Rust:** `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test -p rom-server` (and workspace tests).
2. **Frontend:** `vp test run` on all new studio tests + `apps/web/src/reactCompilerCoverage.test.ts`, `vp run typecheck`, `vp run -r i18n:check`, `pnpm --filter @t3tools/web build`.
3. **Design & Privacy Audits:** `impeccable.cmd detect --json` on modified UI files and `pnpm run audit:privacy` (0 violations).
4. **CI-First Release Flow:**
   - Push `dev-nightly` to `origin` (`https://github.com/lucasram20/opera.git`).
   - Watch `.github/workflows/ci.yml` pass across all jobs (Privacy Audit, Ubuntu/Windows/macOS Rust + Web build, Typecheck, Test Packages).
   - Only after CI is 100% green: fast-forward `main` to `dev-nightly`, push `main` to trigger `.github/workflows/release.yml` for `v0.1.2`, and monitor the release workflow to completion.
