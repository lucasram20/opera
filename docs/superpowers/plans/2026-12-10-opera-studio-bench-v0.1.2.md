# Opera v0.1.2 Studio Bench UI & Blender Bridge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rehaul Opera's frontend into a Cinema Darkroom `finn-x-blender-mcp` Blender video studio bench with Opera branding, a Studio/Dev mode switch, and a lightweight read-only Rust studio bridge, then verify via CI on `dev-nightly` and ship `v0.1.2`.

**Architecture:** Introduce a self-contained `apps/web/src/components/studio/` module backed by a persisted Zustand store (`studioStore`), canonical `finn-x-blender-mcp` recipe/prompt definitions (`studioRecipes`), and a single-origin HTTP client (`studioApi`) reading 3 new read-only `rom-server` endpoints (`/api/studio/status`, `/api/studio/shots`, `/api/studio/media/{shot}/{kind}/{file}`). In Studio Mode (default), Opera renders the studio bench, context strip, inspector card, and right-panel Stage Monitor while leaving the Obsidian-Prism matrix background and `ChatComposer` untouched; toggling Dev Mode restores all Romulus coding/git controls.

**Tech Stack:** Rust (`axum`, `tokio`, `serde_json`, `dirs`), React 19 + React Compiler, TypeScript, Tailwind CSS v4, Zustand, `gt-react` i18n, Vitest (`vp test run`).

**Spec:** `docs/superpowers/specs/2026-12-10-opera-studio-bench-design.md`

## Global Constraints

- Preserve Obsidian-Prism dark matrix background and `ChatComposer` untouched.
- Zero telemetry (`pnpm run audit:privacy` must pass with 0 violations).
- Never bake in origins (`VITE_HTTP_URL` / `VITE_WS_URL`).
- React Compiler compliance (`reactCompilerCoverage.test.ts` passes; zero `useMemo`/`useCallback`).
- Do not restyle `components/ui` primitives (`shadcn/no-restyle`).
- No eyebrows/kickers above headings, no nested cards, no continuously repainting CSS animations, Lucide icons only.
- Wrap user-facing copy in `gt-react` and verify `vp run -r i18n:check`.
- Push `dev-nightly` to `origin` (`lucasram20/opera`) and confirm CI passes BEFORE merging `main` and triggering `v0.1.2` release.

---

### Task 1: Rust Read-Only Studio Status, Shots & Safe Media API

**Files:**

- Modify: `crates/rom-server/src/studio.rs`
- Modify: `crates/rom-server/src/http/endpoints.rs`

**Interfaces:**

- Produces in `studio.rs`:
  - `pub struct StudioStatus { blender_installed, blender_path, blender_mcp_installed, blender_mcp_path, skill_published, skill_path, output_root }`
  - `pub struct StudioShotSummary { name, modified_at_ms, has_blend, blend_file, frame_count, stills, videos }`
  - `pub struct StudioShotsListing { output_root, shots }`
  - `pub fn studio_status() -> StudioStatus`
  - `pub fn list_studio_shots(limit: usize) -> StudioShotsListing`
  - `pub fn resolve_studio_media_path(shot: &str, kind: &str, file: &str) -> Option<(PathBuf, &'static str)>`
- Produces HTTP routes in `endpoints.rs`:
  - `GET /api/studio/status`
  - `GET /api/studio/shots`
  - `GET /api/studio/media/{shot}/{kind}/{file}` (with HTTP `Range` support for video playback)

- [ ] **Step 1:** Add unit tests in `crates/rom-server/src/studio.rs` for `list_studio_shots_in`, `resolve_studio_media_path_in` (valid PNG/MP4, traversal rejection `..`, bad kind, bad extension), and `studio_status`.
- [ ] **Step 2:** Implement `studio_status`, `list_studio_shots`, and `resolve_studio_media_path` in `crates/rom-server/src/studio.rs`.
- [ ] **Step 3:** Register and implement the 3 authenticated read-only handlers in `crates/rom-server/src/http/endpoints.rs`.
- [ ] **Step 4:** Run `cargo test -p rom-server studio` and `cargo clippy -p rom-server --all-targets -- -D warnings`.

---

### Task 2: Opera Brand Mark Replacement

**Files:**

- Create: `apps/web/src/components/studio/OperaLogo.tsx`
- Modify: `apps/web/src/components/RomWordmark.tsx`
- Modify: `apps/web/src/components/sidebar/SidebarChrome.tsx`
- Modify: `apps/web/src/components/ui/standalone-page.tsx`

- [ ] **Step 1:** Create `OperaLogo.tsx` rendering `/opera-logo.png` cleanly with accessible alt/decorative handling.
- [ ] **Step 2:** Update `RomWordmark.tsx` (`T3Wordmark`) to a minimalist monochrome Opera cat silhouette SVG (replacing the legacy Romulus pixel-mask).
- [ ] **Step 3:** Update `SidebarChrome.tsx` and `standalone-page.tsx` to use `<OperaLogo />`.

---

### Task 3: Studio Store, `finn-x-blender-mcp` Recipes & Studio HTTP Client

**Files:**

- Create: `apps/web/src/components/studio/studioStore.ts`
- Create: `apps/web/src/components/studio/studioRecipes.ts`
- Create: `apps/web/src/components/studio/studioApi.ts`
- Create: `apps/web/src/components/studio/useStudioData.ts`
- Test: `apps/web/src/components/studio/studioRecipes.test.ts`

- [ ] **Step 1:** Write `studioRecipes.test.ts` verifying prompt generation for Blender 3D recipes (`§ G08`, `§ G07`), Story/Coded recipes (`§ S`, `§ W08`), 9:16 vs 16:9 resolution mapping, non-destructive merging with existing user prompt text, and pipeline stage actions.
- [ ] **Step 2:** Implement `studioRecipes.ts`, `studioStore.ts`, `studioApi.ts`, and `useStudioData.ts`.
- [ ] **Step 3:** Run `vp test run apps/web/src/components/studio/studioRecipes.test.ts`.

---

### Task 4: Cinema Darkroom Studio UI Components

**Files:**

- Create: `apps/web/src/components/studio/OperaStudioBench.tsx`
- Create: `apps/web/src/components/studio/StudioContextStrip.tsx`
- Create: `apps/web/src/components/studio/StudioInspectorCard.tsx`
- Create: `apps/web/src/components/studio/StudioStagePanel.tsx`
- Modify: `apps/web/src/components/onboarding/OperaBenchPanel.tsx`
- Test: `apps/web/src/components/studio/OperaStudioBench.browser.test.tsx`

- [ ] **Step 1:** Implement `OperaStudioBench.tsx` (Format/Aspect/FPS spec bar, 2-tab `finn-x-blender-mcp` Recipe Deck, 6-step Pipeline Filmstrip + timecode ticks + composer draft injection).
- [ ] **Step 2:** Implement `StudioContextStrip.tsx` (live Blender MCP status indicator, active spec chip, output root readout, Stage Monitor toggle, `Studio / Dev` switch, trailing permissions slot).
- [ ] **Step 3:** Implement `StudioInspectorCard.tsx` (floating right-hand Cinema Darkroom card showing Blender/MCP/Skill status, active shot spec, and recent rendered stills/MP4s).
- [ ] **Step 4:** Implement `StudioStagePanel.tsx` (right-panel Stage Monitor with 4K still viewer, side-by-side comparison mode, MP4 video player, and quick stage prompt actions).
- [ ] **Step 5:** Update `OperaBenchPanel.tsx` to delegate to `OperaStudioBench` with optional `draftId`.

---

### Task 5: Wire Studio Mode, Stage Monitor Surface & Studio Copy Into Shell

**Files:**

- Modify: `apps/web/src/rightPanelStore.ts`
- Modify: `apps/web/src/components/chat/RightPanelSurfaceContent.tsx`
- Modify: `apps/web/src/components/chat/DraftHeroHeadline.tsx`
- Modify: `apps/web/src/components/chat/DraftHeroProjectHeading.tsx`
- Modify: `apps/web/src/components/ChatView.tsx`
- Modify: `apps/web/src/components/sidebar/SidebarChrome.tsx`
- Modify: `apps/web/src/i18n/translations/*.json` (via `i18n` sync / check)

- [ ] **Step 1:** Register `"studio"` in `rightPanelStore.ts` (`RIGHT_PANEL_KINDS`, `RightPanelSurface`, `openStudioStage`) and render `<StudioStagePanel>` in `RightPanelSurfaceContent.tsx`.
- [ ] **Step 2:** Wire `workspaceMode === "studio"` vs `"dev"` in `ChatView.tsx` (below-composer `StudioContextStrip` vs `BranchToolbar`, right-side `StudioInspectorCard` vs `ThreadDetailsPanel`), `DraftHeroHeadline.tsx` (pass `draftId` to `OperaBenchPanel`), `DraftHeroProjectHeading.tsx` (studio copy), and `SidebarChrome.tsx` (hide PR/Issue utility rows in Studio Mode, keep them in Dev Mode).
- [ ] **Step 3:** Sync/verify i18n catalogs with `vp run -r i18n:check`.

---

### Task 6: Version `0.1.2` Bump, Full Verification & CI-First Release

**Files:**

- Modify: `Cargo.toml`
- Modify: `apps/desktop-tauri/package.json`
- Modify: `apps/desktop-tauri/src-tauri/Cargo.toml`
- Modify: `apps/desktop-tauri/src-tauri/tauri.conf.json`
- Modify: `apps/web/package.json`

- [ ] **Step 1:** Bump versions from `0.1.1` to `0.1.2` across all 5 manifests.
- [ ] **Step 2:** Run full local verification gates:
  - `pnpm run audit:privacy`
  - `cargo fmt --all -- --check`
  - `cargo clippy --workspace --all-targets -- -D warnings`
  - `cargo test -p rom-server`
  - `vp run typecheck`
  - `vp test run apps/web/src/components/studio/studioRecipes.test.ts apps/web/src/reactCompilerCoverage.test.ts`
  - `vp run -r i18n:check`
  - `pnpm --filter @t3tools/web build`
  - `impeccable.cmd detect --json` on modified studio UI files
- [ ] **Step 3:** Commit and push to `origin dev-nightly`, watch `.github/workflows/ci.yml` pass 100%.
- [ ] **Step 4:** Fast-forward `main` to `dev-nightly`, push `origin main` to trigger `.github/workflows/release.yml` for `v0.1.2`, and verify completion.
