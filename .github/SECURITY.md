# Security Policy

**Opera** is a desktop video studio bench for Windows, macOS, and Linux. The shell is Tauri v2, the window is the React studio frontend, and the backend is Rust. Agents connect through their own official Agent Client Protocol (ACP) credentials, and Blender connects locally via the official Blender MCP.

## Reporting a Vulnerability

Report vulnerabilities in Opera privately through the **Security** tab of this repository:

- **GitHub Security Advisories:** [Report a vulnerability on `lucasram20/opera`](https://github.com/lucasram20/opera/security/advisories/new)
- **Security Overview:** [github.com/lucasram20/opera/security](https://github.com/lucasram20/opera/security)

Do **not** open a public GitHub issue for a suspected vulnerability, and do not disclose it publicly until the maintainers have had a reasonable chance to investigate and ship a fix.

## Supported Versions

Security fixes go to the latest release on `main`. `dev-nightly` is the working branch. Fixes land there first, then move to `main` with the release.

## Threat model

See [SECURITY.md](../SECURITY.md) for who is trusted with a session, which boundaries a real finding crosses, and where enforcement lives.
