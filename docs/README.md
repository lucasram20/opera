# Opera Docs

Opera is a desktop video-creation bench for TikTok, Instagram Reels, and YouTube Shorts. Official ACP coding agents (Claude, Codex, Cursor, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, and registry ACP agents) drive Blender through the official Blender MCP and the embedded `finn-x-blender-mcp` skill.

## Start Here

- **[Product Overview](../README.md)** — Stack, Blender MCP setup, installers, and development commands.
- **[Opera Changelog](./changelogs/changelogs.md)** — Release notes for Opera `v0.1.0` → `v0.1.2`.
- **[Opera Studio Bench Spec](./specs/opera-studio-bench-v0.1.2.md)** — Cinema Darkroom studio UI architecture, `finn-x-blender-mcp` integration, Studio/Dev mode switching, and the read-only Rust Studio HTTP bridge.
- **[Security Policy](../SECURITY.md)** — Reporting vulnerabilities and local security boundaries.

## Blender & Video Production

- Full single-file skill shipped with Opera: [`skills/blender/SKILL.md`](../skills/blender/SKILL.md) (also published to `.agents/skills/finn-x-blender-mcp/SKILL.md`).
- Six-step shot workflow: **Check Tools → Reference Frame → Shot Brief → Build in Blender → 4K Test Still → Background Render & MP4 Delivery**.

## User Guides

- [User Guide Index](./user/README.md) · [Composer & context](./user/composer.md) · [ACP providers](./user/providers-acp.md) · [MCP servers & skills](./user/tools.md) · [Appearance & themes](./user/appearance.md) · [Remote access](./user/remote-access.md) · [Voice input](./user/voice-input.md)

## Technical Internals

- [00 · Glossary](./internals/00_glossary.md)
- [01 · Architecture](./internals/01_architecture.md)
- [03 · Providers & ACP](./internals/03_providers.md)
- [04 · Environment auth](./internals/04_environment-auth.md)
- [05 · Remote environments](./internals/05_remote.md)
- [08 · Privacy & local observability](./internals/08_product-analytics.md)
- [09 · Connection runtime](./internals/09_connection-runtime.md)
- [10 · Web UI](./internals/10_web-ui.md)
- [14 · Translating the UI (i18n)](./internals/14_i18n.md)
- [15 · Testing](./internals/15_testing.md)
- [16 · Performance regressions](./internals/16_performance-regressions.md)
