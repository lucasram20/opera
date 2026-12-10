//! Opera studio defaults: the Blender MCP server for agent sessions, and the
//! full `finn-x-blender-mcp` skill published where ACP agents load skills.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use rom_providers::adapter::McpBridgeInjection;
use serde::Serialize;
use serde_json::Value;

const BLENDER_SERVER: &str = "blender";
const RESERVED_SERVERS: &[&str] = &["t3-code", "t3-code-direct"];
/// The all-in-one skill is about 1 MB. A shorter file is not that skill.
const FULL_SKILL_MIN_BYTES: u64 = 100_000;
const MAX_STUDIO_SHOTS_LIMIT: usize = 50;
/// Full `finn-x-blender-mcp` skill compiled directly into the server binary so installed Opera
/// desktop builds always publish and verify the skill without relying on a repo checkout on disk.
const EMBEDDED_BLENDER_SKILL: &str = include_str!("../../../skills/blender/SKILL.md");

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StudioStatus {
    pub blender_installed: bool,
    pub blender_path: Option<String>,
    pub blender_mcp_installed: bool,
    pub blender_mcp_path: Option<String>,
    pub skill_published: bool,
    pub skill_path: Option<String>,
    pub output_root: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StudioShotSummary {
    pub name: String,
    pub modified_at_ms: u64,
    pub has_blend: bool,
    pub blend_file: Option<String>,
    pub frame_count: usize,
    pub stills: Vec<String>,
    pub videos: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StudioShotsListing {
    pub output_root: Option<String>,
    pub shots: Vec<StudioShotSummary>,
}

/// Reports local Blender, Blender MCP, `finn-x-blender-mcp` skill, and output directory readiness.
pub fn studio_status() -> StudioStatus {
    let blender_path = resolve_blender_executable();
    let blender_mcp_path = resolve_blender_mcp_command();
    if resolved_published_or_source_skill().is_none() {
        publish_blender_skill();
    }
    let skill_path = resolved_published_or_source_skill()
        .map(|path| path.display().to_string())
        .or_else(|| {
            (EMBEDDED_BLENDER_SKILL.len() as u64 >= FULL_SKILL_MIN_BYTES)
                .then(|| "embedded://finn-x-blender-mcp/SKILL.md".to_owned())
        });
    let output_root = resolve_output_root().map(|path| path.display().to_string());
    StudioStatus {
        blender_installed: blender_path.is_some(),
        blender_path,
        blender_mcp_installed: blender_mcp_path.is_some(),
        blender_mcp_path,
        skill_published: skill_path.is_some(),
        skill_path,
        output_root,
    }
}

/// Lists recent Blender/Opera shot directories under the configured output root.
pub fn list_studio_shots(limit: usize) -> StudioShotsListing {
    let clamped = limit.clamp(1, MAX_STUDIO_SHOTS_LIMIT);
    let Some(root) = resolve_output_root() else {
        return StudioShotsListing {
            output_root: None,
            shots: Vec::new(),
        };
    };
    let shots = list_studio_shots_in(&root, clamped);
    StudioShotsListing {
        output_root: Some(root.display().to_string()),
        shots,
    }
}

/// Safely resolves a read-only studio media file (`stills`, `frames`, or `video`) under the output root.
pub fn resolve_studio_media_path(
    shot: &str,
    kind: &str,
    file: &str,
) -> Option<(PathBuf, &'static str)> {
    let root = resolve_output_root()?;
    resolve_studio_media_path_in(&root, shot, kind, file)
}

fn resolve_output_root() -> Option<PathBuf> {
    if let Ok(path) = std::env::var("OPERA_STUDIO_OUTPUT_DIR") {
        let candidate = PathBuf::from(path);
        if candidate.is_dir() {
            return Some(candidate);
        }
    }
    dirs::download_dir().filter(|path| path.is_dir())
}

fn resolved_published_or_source_skill() -> Option<PathBuf> {
    if let Some(home) = dirs::home_dir() {
        let published = home
            .join(".agents")
            .join("skills")
            .join("finn-x-blender-mcp")
            .join("SKILL.md");
        if is_full_skill(&published) {
            return Some(published);
        }
    }
    blender_skill_source()
}

fn is_safe_segment(segment: &str) -> bool {
    !segment.is_empty()
        && segment != "."
        && segment != ".."
        && !segment.contains('/')
        && !segment.contains('\\')
        && !segment.contains('\0')
        && !segment.contains(':')
}

fn media_content_type(kind: &str, file: &str) -> Option<&'static str> {
    let ext = Path::new(file)
        .extension()
        .and_then(|value| value.to_str())?
        .to_ascii_lowercase();
    match (kind, ext.as_str()) {
        ("stills" | "frames", "png") => Some("image/png"),
        ("stills" | "frames", "jpg" | "jpeg") => Some("image/jpeg"),
        ("stills" | "frames", "webp") => Some("image/webp"),
        ("video", "mp4") => Some("video/mp4"),
        ("video", "webm") => Some("video/webm"),
        _ => None,
    }
}

fn resolve_studio_media_path_in(
    root: &Path,
    shot: &str,
    kind: &str,
    file: &str,
) -> Option<(PathBuf, &'static str)> {
    if !is_safe_segment(shot) || !is_safe_segment(file) {
        return None;
    }
    let content_type = media_content_type(kind, file)?;
    let relative = match kind {
        "stills" => root.join(shot).join("stills").join(file),
        "frames" => root.join(shot).join("frames").join(file),
        "video" => root.join(shot).join(file),
        _ => return None,
    };
    let canonical_root = dunce::canonicalize(root).ok()?;
    let canonical_target = dunce::canonicalize(&relative).ok()?;
    if !canonical_target.starts_with(&canonical_root) || !canonical_target.is_file() {
        return None;
    }
    Some((canonical_target, content_type))
}

fn modified_ms(path: &Path) -> u64 {
    std::fs::metadata(path)
        .and_then(|meta| meta.modified())
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|dur| u64::try_from(dur.as_millis()).unwrap_or(u64::MAX))
        .unwrap_or(0)
}

fn is_image_file(name: &str) -> bool {
    matches!(
        Path::new(name)
            .extension()
            .and_then(|ext| ext.to_str())
            .map(|ext| ext.to_ascii_lowercase())
            .as_deref(),
        Some("png" | "jpg" | "jpeg" | "webp")
    )
}

fn is_video_file(name: &str) -> bool {
    matches!(
        Path::new(name)
            .extension()
            .and_then(|ext| ext.to_str())
            .map(|ext| ext.to_ascii_lowercase())
            .as_deref(),
        Some("mp4" | "webm")
    )
}

fn list_studio_shots_in(root: &Path, limit: usize) -> Vec<StudioShotSummary> {
    let Ok(entries) = std::fs::read_dir(root) else {
        return Vec::new();
    };
    let mut shots = Vec::new();
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_dir() {
            continue;
        }
        let Some(name) = entry.file_name().to_str().map(ToOwned::to_owned) else {
            continue;
        };
        if !is_safe_segment(&name) || name.starts_with('.') {
            continue;
        }

        let mut blend_file: Option<String> = None;
        let mut videos = Vec::new();
        let mut latest_ms = modified_ms(&path);

        if let Ok(children) = std::fs::read_dir(&path) {
            for child in children.flatten() {
                let child_path = child.path();
                if !child_path.is_file() {
                    continue;
                }
                let Some(file_name) = child.file_name().to_str().map(ToOwned::to_owned) else {
                    continue;
                };
                if file_name.to_ascii_lowercase().ends_with(".blend") {
                    latest_ms = latest_ms.max(modified_ms(&child_path));
                    if blend_file.is_none() {
                        blend_file = Some(file_name);
                    }
                } else if is_video_file(&file_name) {
                    latest_ms = latest_ms.max(modified_ms(&child_path));
                    videos.push(file_name);
                }
            }
        }
        videos.sort();

        let mut stills = Vec::new();
        let stills_dir = path.join("stills");
        if stills_dir.is_dir()
            && let Ok(still_entries) = std::fs::read_dir(&stills_dir)
        {
            for item in still_entries.flatten() {
                let item_path = item.path();
                if !item_path.is_file() {
                    continue;
                }
                let Some(file_name) = item.file_name().to_str().map(ToOwned::to_owned) else {
                    continue;
                };
                if is_image_file(&file_name) {
                    latest_ms = latest_ms.max(modified_ms(&item_path));
                    stills.push(file_name);
                }
            }
        }
        stills.sort();

        let mut frame_count = 0usize;
        let frames_dir = path.join("frames");
        if frames_dir.is_dir()
            && let Ok(frame_entries) = std::fs::read_dir(&frames_dir)
        {
            for item in frame_entries.flatten() {
                let item_path = item.path();
                if item_path.is_file() && item.file_name().to_str().is_some_and(is_image_file) {
                    frame_count += 1;
                }
            }
        }

        let has_blend = blend_file.is_some();
        if !has_blend && stills.is_empty() && videos.is_empty() && frame_count == 0 {
            continue;
        }

        shots.push(StudioShotSummary {
            name,
            modified_at_ms: latest_ms,
            has_blend,
            blend_file,
            frame_count,
            stills,
            videos,
        });
    }

    shots.sort_by(|a, b| {
        b.modified_at_ms
            .cmp(&a.modified_at_ms)
            .then_with(|| a.name.cmp(&b.name))
    });
    shots.truncate(limit);
    shots
}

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
/// Prefers an explicit `OPERA_BLENDER_SKILL` / repo copy when present and falls back to the
/// embedded skill compiled into Opera so installed desktop builds always publish cleanly.
pub fn publish_blender_skill() {
    let source = blender_skill_source();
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
        let result = match &source {
            Some(path) => copy_if_changed(path, &dest),
            None => write_embedded_if_changed(EMBEDDED_BLENDER_SKILL.as_bytes(), &dest),
        };
        if let Err(error) = result {
            tracing::warn!(
                target: "rom_server::studio",
                %error,
                dest = %dest.display(),
                "could not publish the blender skill"
            );
        }
    }
}

fn write_embedded_if_changed(bytes: &[u8], dest: &Path) -> std::io::Result<()> {
    if let Ok(dst_meta) = std::fs::metadata(dest)
        && dst_meta.len() == bytes.len() as u64
    {
        return Ok(());
    }
    if let Some(parent) = dest.parent() {
        std::fs::create_dir_all(parent)?;
    }
    std::fs::write(dest, bytes)?;
    Ok(())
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

    #[test]
    fn lists_only_shot_directories_with_media_or_blend_files() {
        let tmp = tempfile::tempdir().unwrap();
        let shot = tmp.path().join("pocket-watch");
        std::fs::create_dir_all(shot.join("stills")).unwrap();
        std::fs::create_dir_all(shot.join("frames")).unwrap();
        std::fs::write(shot.join("pocket-watch.blend"), b"blend").unwrap();
        std::fs::write(shot.join("stills").join("hero.png"), b"png").unwrap();
        std::fs::write(shot.join("frames").join("frame_0001.png"), b"f1").unwrap();
        std::fs::write(shot.join("frames").join("frame_0002.png"), b"f2").unwrap();
        std::fs::write(shot.join("pocket-watch_4K.mp4"), b"mp4").unwrap();

        // Unrelated directory should be skipped.
        let random = tmp.path().join("invoices");
        std::fs::create_dir_all(&random).unwrap();
        std::fs::write(random.join("doc.pdf"), b"pdf").unwrap();

        let listed = list_studio_shots_in(tmp.path(), 10);
        assert_eq!(listed.len(), 1);
        let item = &listed[0];
        assert_eq!(item.name, "pocket-watch");
        assert!(item.has_blend);
        assert_eq!(item.blend_file.as_deref(), Some("pocket-watch.blend"));
        assert_eq!(item.frame_count, 2);
        assert_eq!(item.stills, vec!["hero.png".to_owned()]);
        assert_eq!(item.videos, vec!["pocket-watch_4K.mp4".to_owned()]);
    }

    #[test]
    fn resolves_valid_studio_media_and_rejects_traversal_and_bad_extensions() {
        let tmp = tempfile::tempdir().unwrap();
        let shot = tmp.path().join("neon-city");
        std::fs::create_dir_all(shot.join("stills")).unwrap();
        std::fs::write(shot.join("stills").join("still_01.png"), b"png").unwrap();
        std::fs::write(shot.join("neon-city_4K.mp4"), b"mp4").unwrap();
        std::fs::write(shot.join("secret.txt"), b"secret").unwrap();

        let still = resolve_studio_media_path_in(tmp.path(), "neon-city", "stills", "still_01.png");
        assert!(still.is_some());
        assert_eq!(still.unwrap().1, "image/png");

        let video =
            resolve_studio_media_path_in(tmp.path(), "neon-city", "video", "neon-city_4K.mp4");
        assert!(video.is_some());
        assert_eq!(video.unwrap().1, "video/mp4");

        assert!(resolve_studio_media_path_in(tmp.path(), "..", "stills", "still_01.png").is_none());
        assert!(
            resolve_studio_media_path_in(tmp.path(), "neon-city", "stills", "../secret.txt")
                .is_none()
        );
        assert!(
            resolve_studio_media_path_in(tmp.path(), "neon-city", "video", "secret.txt").is_none()
        );
        assert!(
            resolve_studio_media_path_in(tmp.path(), "neon-city", "other", "still_01.png")
                .is_none()
        );
    }
}
