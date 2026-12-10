# Security Policy

**Opera** is a desktop bench for short videos. The shell is Tauri v2, the window is the existing React frontend, and the backend is Rust. Agents sign in through their own official ACP. Opera is **not affiliated with, endorsed by, or maintained by T3 Tools, Inc.**

## Reporting a Vulnerability

Report vulnerabilities in Opera privately through the **Security** tab of this repository:

- **GitHub Security Advisories:** [Report a vulnerability on `lucasram20/opera`](https://github.com/lucasram20/opera/security/advisories/new)
- **Security Overview:** [github.com/lucasram20/opera/security](https://github.com/lucasram20/opera/security)

Do **not** open a public GitHub issue for a suspected vulnerability, and do not disclose it publicly until the maintainers have had a reasonable chance to investigate and ship a fix.

## Supported Versions

Security fixes go to the latest release on `main`. `dev-nightly` is the working branch. Fixes land there first, then move to `main` with the release.

## Threat model

See [SECURITY.md](../SECURITY.md) for who is trusted with a session, which boundaries a real finding crosses, and where enforcement lives.
