//! Opera studio defaults: the Blender MCP server for agent sessions, and the
//! full `finn-x-blender-mcp` skill published where ACP agents load skills.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use rom_providers::adapter::McpBridgeInjection;
use serde_json::Value;

const BLENDER_SERVER: &str = "blender";
const RESERVED_SERVERS: &[&str] = &["t3-code", "t3-code-direct"];
/// The all-in-one skill is about 1 MB. A shorter file is not that skill.
const FULL_SKILL_MIN_BYTES: u64 = 100_000;

/// MCP servers for one provider session: the environment's `settings.json`
/// entries, plus the Blender server when this machine has `blender-mcp`.
pub fn session_mcp_servers(settings: &Value) -> Vec<McpBridgeInjection> {
    let configured = settings.get("mcpServers").and_then(Value::as_object);
    let mut servers = Vec::new();
    if let Some(map) = configured {
        for (name, entry) in map {
            if RESERVED_SERVERS.contains(&name.as_str()) {
                continue;
            }
            if let Some(server) = injection_from_entry(name, entry) {
                servers.push(server);
            }
        }
    }
    let blender_configured = configured.is_some_and(|map| map.contains_key(BLENDER_SERVER));
    if !blender_configured && let Some(blender) = resolve_blender_mcp() {
        servers.push(blender);
    }
    servers
}

/// Copies the full Blender skill to the skill folders ACP agents read.
/// The copy is the source file unchanged.
pub fn publish_blender_skill() {
    let Some(source) = blender_skill_source() else {
        tracing::debug!(target: "rom_server::studio", "full blender skill was not found");
        return;
    };
    let Some(home) = dirs::home_dir() else {
        return;
    };
    let destinations = [
        home.join(".agents")
            .join("skills")
            .join("finn-x-blender-mcp")
            .join("SKILL.md"),
        home.join(".claude")
            .join("skills")
            .join("finn-x-blender-mcp")
            .join("SKILL.md"),
        home.join(".cursor")
            .join("skills")
            .join("finn-x-blender-mcp")
            .join("SKILL.md"),
        home.join(".codex")
            .join("skills")
            .join("finn-x-blender-mcp")
            .join("SKILL.md"),
    ];
    for dest in destinations {
        if let Err(error) = copy_if_changed(&source, &dest) {
            tracing::warn!(
                target: "rom_server::studio",
                %error,
                dest = %dest.display(),
                "could not publish the blender skill"
            );
        }
    }
}

fn blender_skill_source() -> Option<PathBuf> {
    let mut candidates = Vec::new();
    if let Ok(path) = std::env::var("OPERA_BLENDER_SKILL") {
        candidates.push(PathBuf::from(path));
    }
    if let Ok(cwd) = std::env::current_dir() {
        candidates.push(cwd.join("skills").join("blender").join("SKILL.md"));
        candidates.push(
            cwd.join(".agents")
                .join("skills")
                .join("finn-x-blender-mcp")
                .join("SKILL.md"),
        );
    }
    if let Ok(exe) = std::env::current_exe()
        && let Some(dir) = exe.parent()
    {
        candidates.push(dir.join("skills").join("blender").join("SKILL.md"));
        candidates.push(
            dir.join("..")
                .join("..")
                .join("..")
                .join("skills")
                .join("blender")
                .join("SKILL.md"),
        );
    }
    candidates.into_iter().find(|path| is_full_skill(path))
}

fn is_full_skill(path: &Path) -> bool {
    std::fs::metadata(path)
        .map(|meta| meta.is_file() && meta.len() >= FULL_SKILL_MIN_BYTES)
        .unwrap_or(false)
}

fn copy_if_changed(source: &Path, dest: &Path) -> std::io::Result<()> {
    let src_meta = std::fs::metadata(source)?;
    if let Ok(dst_meta) = std::fs::metadata(dest)
        && dst_meta.len() == src_meta.len()
        && dst_meta.modified().ok() >= src_meta.modified().ok()
    {
        return Ok(());
    }
    if let Some(parent) = dest.parent() {
        std::fs::create_dir_all(parent)?;
    }
    std::fs::copy(source, dest)?;
    Ok(())
}

fn injection_from_entry(name: &str, entry: &Value) -> Option<McpBridgeInjection> {
    if entry.get("enabled").and_then(Value::as_bool) == Some(false) {
        return None;
    }
    let transport = entry.get("transport").unwrap_or(entry);
    if transport.get("type").and_then(Value::as_str) == Some("http")
        || transport.get("url").is_some()
    {
        let url = transport.get("url").and_then(Value::as_str)?;
        return Some(McpBridgeInjection {
            server_name: name.to_owned(),
            command: String::new(),
            args: Vec::new(),
            env: BTreeMap::new(),
            http_url: Some(expand_placeholders(url)),
        });
    }
    let command = transport
        .get("command")
        .and_then(Value::as_str)
        .filter(|command| !command.is_empty())?;
    let args = transport
        .get("args")
        .and_then(Value::as_array)
        .map(|items| {
            items
                .iter()
                .filter_map(|item| item.as_str().map(expand_placeholders))
                .collect()
        })
        .unwrap_or_default();
    let env = transport.get("env").map(env_from_value).unwrap_or_default();
    Some(McpBridgeInjection {
        server_name: name.to_owned(),
        command: expand_placeholders(command),
        args,
        env,
        http_url: None,
    })
}

fn env_from_value(value: &Value) -> BTreeMap<String, String> {
    match value {
        Value::Object(map) => map
            .iter()
            .filter_map(|(key, item)| {
                item.as_str()
                    .map(|raw| (key.clone(), expand_placeholders(raw)))
            })
            .collect(),
        Value::Array(items) => items
            .iter()
            .filter_map(|item| {
                let name = item.get("name")?.as_str()?;
                let raw = item.get("value").and_then(Value::as_str).unwrap_or("");
                if item.get("valueRedacted").and_then(Value::as_bool) == Some(true)
                    && raw.is_empty()
                {
                    return None;
                }
                Some((name.to_owned(), expand_placeholders(raw)))
            })
            .collect(),
        _ => BTreeMap::new(),
    }
}

fn expand_placeholders(input: &str) -> String {
    let mut rest = input;
    let mut out = String::new();
    while let Some(start) = rest.find("${") {
        out.push_str(&rest[..start]);
        let after = &rest[start + 2..];
        let Some(end) = after.find('}') else {
            out.push_str(rest);
            return out;
        };
        let token = &after[..end];
        let name = token.strip_prefix("env:").unwrap_or(token);
        match std::env::var(name) {
            Ok(value) => out.push_str(&value),
            Err(_) => {
                out.push_str("${");
                out.push_str(token);
                out.push('}');
            }
        }
        rest = &after[end + 1..];
    }
    out.push_str(rest);
    out
}

fn resolve_blender_mcp() -> Option<McpBridgeInjection> {
    let command = resolve_blender_mcp_command()?;
    let mut env = BTreeMap::new();
    if let Some(blender) = resolve_blender_executable() {
        env.insert("BLENDER_PATH".to_owned(), blender);
    }
    tracing::info!(
        target: "rom_server::studio",
        command = %command,
        "injecting the blender MCP server into agent sessions"
    );
    Some(McpBridgeInjection {
        server_name: BLENDER_SERVER.to_owned(),
        command,
        args: Vec::new(),
        env,
        http_url: None,
    })
}

fn resolve_blender_mcp_command() -> Option<String> {
    if let Ok(path) = std::env::var("BLENDER_MCP")
        && Path::new(&path).is_file()
    {
        return Some(path);
    }
    if let Ok(found) = which::which("blender-mcp") {
        return Some(found.display().to_string());
    }
    if let Ok(found) = which::which("blender-mcp.exe") {
        return Some(found.display().to_string());
    }
    let home = dirs::home_dir()?;
    for name in ["blender-mcp.exe", "blender-mcp"] {
        let candidate = home.join(".local").join("bin").join(name);
        if candidate.is_file() {
            return Some(candidate.display().to_string());
        }
    }
    None
}

fn resolve_blender_executable() -> Option<String> {
    if let Ok(path) = std::env::var("BLENDER_PATH")
        && Path::new(&path).is_file()
    {
        return Some(path);
    }
    const CANDIDATES: &[&str] = &[
        r"G:\Apps\Blender Foundation\blender.exe",
        r"C:\Program Files\Blender Foundation\Blender 5.0\blender.exe",
        r"C:\Program Files\Blender Foundation\Blender 4.5\blender.exe",
        r"C:\Program Files\Blender Foundation\Blender 4.4\blender.exe",
        r"C:\Program Files\Blender Foundation\Blender 4.2\blender.exe",
        "/Applications/Blender.app/Contents/MacOS/Blender",
        "/usr/bin/blender",
    ];
    for candidate in CANDIDATES {
        if Path::new(candidate).is_file() {
            return Some((*candidate).to_owned());
        }
    }
    which::which("blender")
        .ok()
        .map(|path| path.display().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn parses_stdio_shorthand_and_skips_a_disabled_server() {
        let settings = json!({
            "mcpServers": {
                "playwright": { "command": "npx", "args": ["@playwright/mcp"], "env": { "A": "1" } },
                "reports": { "enabled": false, "command": "reports-mcp" },
                "docs": {
                    "enabled": true,
                    "transport": {
                        "type": "stdio",
                        "command": "docs-mcp",
                        "args": [],
                        "env": [{ "name": "TOKEN", "value": "secret" }]
                    }
                }
            }
        });
        let servers = session_mcp_servers(&settings);
        let names: Vec<_> = servers
            .iter()
            .map(|server| server.server_name.as_str())
            .collect();
        assert!(names.contains(&"playwright"));
        assert!(names.contains(&"docs"));
        assert!(!names.contains(&"reports"));
        let docs = servers
            .iter()
            .find(|server| server.server_name == "docs")
            .unwrap();
        assert_eq!(docs.env.get("TOKEN").map(String::as_str), Some("secret"));
    }

    #[test]
    fn a_configured_blender_server_is_not_replaced() {
        let settings = json!({
            "mcpServers": {
                "blender": { "enabled": false, "command": "blender-mcp" }
            }
        });
        let servers = session_mcp_servers(&settings);
        assert!(servers.iter().all(|server| server.server_name != "blender"));
    }

    #[test]
    fn leaves_an_unset_placeholder_in_place() {
        let expanded = expand_placeholders("Bearer ${OPERA_STUDIO_MISSING_TOKEN}");
        assert_eq!(expanded, "Bearer ${OPERA_STUDIO_MISSING_TOKEN}");
    }
}
