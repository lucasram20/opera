<p align="center">
  <img src="./assets/logos/opera-logo.png" width="128" height="128" alt="Opera" />
</p>

<h1 align="center">Opera</h1>

<p align="center">
  <strong>A desktop bench for TikTok, Instagram, and YouTube shorts.</strong><br />
  Tauri v2, the existing React frontend, a Rust backend, and official agent ACP.<br />
  Windows, macOS, and Linux.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white" alt="Rust" />
  <img src="https://img.shields.io/badge/Tauri_v2-24C8D8?style=for-the-badge&logo=tauri&logoColor=white" alt="Tauri v2" />
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
</p>

<p align="center">
  <a href="https://github.com/lucasram20/opera/releases"><strong>Releases</strong></a> ·
  <a href="#what-it-is">What it is</a> ·
  <a href="#installers">Installers</a> ·
  <a href="#branches">Branches</a> ·
  <a href="./LICENSE">MIT License</a> ·
  <a href="./SECURITY.md">Security</a>
</p>

## What it is

Opera is where short videos get made with coding agents. The desktop window is the existing React frontend (`apps/web`) inside a Tauri v2 shell. The backend is Rust. Agents connect through the official Agent Client Protocol, including Google Antigravity through its own `agy acp` login.

Blender is how agents make the picture. Opera launches the official Blender MCP, and the agent builds the reel, short, or clip in Blender on this machine.

Agents you can run from this shell include Claude, Codex, Cursor, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, and any other ACP agent.

## Stack

| Surface | What ships |
| --- | --- |
| Desktop | Tauri v2 on Windows, macOS, and Linux. The system webview is used, so the installer does not bundle a browser. |
| UI | The React frontend Tauri already loads. |
| Backend | Rust server and SQLite. |
| Agents | Official ACP. Credentials stay in each agent's own account. |
| Picture | Blender, through the official Blender MCP. |

## Blender

Agents create the video in Blender. The bench connects the [official Blender MCP](https://projects.blender.org/lab/blender_mcp) so the agent can run Python inside Blender.

```json
{
  "mcpServers": {
    "blender": {
      "command": "blender-mcp",
      "env": {
        "BLENDER_PATH": "/path/to/blender"
      }
    }
  }
}
```

On this machine the server is `blender-mcp.exe` and `BLENDER_PATH` points at the installed Blender. The agent agrees on one frame, builds that frame, checks a still, then renders. Reels, shorts, and clips are vertical `9:16`. The full Blender skill is in the repo at `skills/blender/finn-x-blender-mcp.md`, so an ACP agent can read it from Opera.

## Installers

Release builds are meant to stay small. Each system gets one native package:

| System | Package | Why this one |
| --- | --- | --- |
| Windows x64 | NSIS (`Opera-Setup-<version>-x64.exe`), LZMA, current user | WebView2 is downloaded by the bootstrapper. It is not embedded in the installer. |
| macOS | DMG | The app uses the system WebKit. |
| Linux x64 | `.deb` and `.rpm` | Both use the system WebKitGTK. An AppImage is not published, because it would pack its own browser. |

Community builds are unsigned. On Windows, SmartScreen may ask you to approve the file. On macOS, use Open to get past Gatekeeper.

## Branches

| Branch | Role |
| --- | --- |
| `main` | Default branch. This is the line releases come from. |
| `dev-nightly` | Day-to-day work. |

## Development

```sh
pnpm --filter @t3tools/web dev
bun --cwd apps/desktop-tauri run dev
cargo run -p rom-cli -- start
```

## License

Opera is released under the [MIT License](./LICENSE).

Report vulnerabilities through [SECURITY.md](./SECURITY.md). Do not file them as public issues.
