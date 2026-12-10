//! Official Agent Client Protocol (ACP) Registry index client, search, and preparation.
//!
//! Fetches and caches the official ACP Registry index from
//! `https://cdn.agentclientprotocol.com/registry/v1/latest/registry.json` and produces
//! wire-compatible DTOs matching `packages/contracts/src/acpRegistry.ts`.

use std::collections::BTreeMap;
use std::sync::OnceLock;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use serde_json::Value;
use tokio::sync::RwLock;

use crate::acp::installer::platform_target;
use crate::error::{ProviderError, ProviderResult};

/// Official ACP Registry JSON index URL.
pub const ACP_REGISTRY_URL: &str =
    "https://cdn.agentclientprotocol.com/registry/v1/latest/registry.json";

/// Maximum agents returned per search call (matches `ACP_REGISTRY_MAX_AGENTS`).
pub const ACP_REGISTRY_MAX_AGENTS: usize = 512;

/// Default search page size when the caller omits `limit`.
pub const DEFAULT_SEARCH_LIMIT: usize = 20;

const REGISTRY_CACHE_TTL: Duration = Duration::from_secs(5 * 60);
const REGISTRY_FETCH_TIMEOUT: Duration = Duration::from_secs(15);

#[derive(Debug, Clone, Deserialize)]
struct RawRegistryEnvelope {
    #[serde(default)]
    version: String,
    #[serde(default)]
    agents: Vec<Value>,
}

#[derive(Debug, Clone)]
pub struct RegistryBinaryTarget {
    pub archive: String,
    pub cmd: String,
    pub sha256: Option<String>,
}

#[derive(Debug, Clone)]
pub struct RegistryPackageTarget {
    pub package: String,
}

#[derive(Debug, Clone)]
pub struct RegistryAgentEntry {
    pub id: String,
    pub name: String,
    pub version: String,
    pub description: String,
    pub authors: Vec<String>,
    pub license: Option<String>,
    pub website: Option<String>,
    pub repository: Option<String>,
    pub icon: Option<String>,
    pub binary: BTreeMap<String, RegistryBinaryTarget>,
    pub npx: Option<RegistryPackageTarget>,
    pub uvx: Option<RegistryPackageTarget>,
}

#[derive(Debug, Clone)]
pub struct RegistryIndex {
    pub version: String,
    pub agents: Vec<RegistryAgentEntry>,
}

/// Wire DTO matching `AcpRegistrySearchAgent` in `packages/contracts/src/acpRegistry.ts`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AcpRegistrySearchAgent {
    pub id: String,
    pub name: String,
    pub version: String,
    pub description: String,
    pub authors: Vec<String>,
    pub license: Option<String>,
    pub website: Option<String>,
    pub repository: Option<String>,
    pub icon: Option<String>,
    pub distribution: String,
    pub integrity: String,
}

/// Wire DTO matching `AcpRegistryPrepareResult` in `packages/contracts/src/acpRegistry.ts`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AcpRegistryPrepareResult {
    pub agent_id: String,
    pub version: String,
    pub distribution: String,
    pub prepared: bool,
}

fn is_valid_agent_id(id: &str) -> bool {
    if id.is_empty() || id.len() > 128 {
        return false;
    }
    let mut chars = id.chars();
    let Some(first) = chars.next() else {
        return false;
    };
    if !(first.is_ascii_lowercase() || first.is_ascii_digit()) {
        return false;
    }
    chars.all(|ch| ch.is_ascii_lowercase() || ch.is_ascii_digit() || matches!(ch, '.' | '_' | '-'))
}

fn is_valid_sha256(value: &str) -> bool {
    value.len() == 64 && value.bytes().all(|b| b.is_ascii_hexdigit())
}

fn truncate_chars(text: &str, max_chars: usize) -> String {
    text.chars().take(max_chars).collect()
}

fn optional_trimmed(value: Option<&Value>, max_chars: usize) -> Option<String> {
    value
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| truncate_chars(s, max_chars))
}

fn optional_https_url(value: Option<&Value>) -> Option<String> {
    let url = optional_trimmed(value, 2_048)?;
    if url.starts_with("https://") {
        Some(url)
    } else {
        None
    }
}

fn parse_raw_agent(value: &Value) -> Option<RegistryAgentEntry> {
    let obj = value.as_object()?;
    let id = optional_trimmed(obj.get("id"), 128)?;
    if !is_valid_agent_id(&id) {
        return None;
    }
    let name = optional_trimmed(obj.get("name"), 160)?;
    let version = optional_trimmed(obj.get("version"), 128)?;
    let description = obj
        .get("description")
        .and_then(Value::as_str)
        .map(|s| truncate_chars(s.trim(), 1_024))
        .unwrap_or_default();
    let authors = obj
        .get("authors")
        .and_then(Value::as_array)
        .map(|arr| {
            arr.iter()
                .filter_map(Value::as_str)
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .take(16)
                .map(|s| truncate_chars(s, 256))
                .collect::<Vec<String>>()
        })
        .unwrap_or_default();
    let license = optional_trimmed(obj.get("license"), 128);
    let website = optional_https_url(obj.get("website"));
    let repository = optional_https_url(obj.get("repository"));
    let icon = optional_https_url(obj.get("icon"));

    let dist = obj.get("distribution").and_then(Value::as_object)?;
    let mut binary = BTreeMap::new();
    if let Some(bin_map) = dist.get("binary").and_then(Value::as_object) {
        for (target, target_val) in bin_map {
            let Some(t_obj) = target_val.as_object() else {
                continue;
            };
            let Some(archive) = optional_https_url(t_obj.get("archive")) else {
                continue;
            };
            let Some(cmd) = optional_trimmed(t_obj.get("cmd"), 1_024) else {
                continue;
            };
            let sha256 = optional_trimmed(t_obj.get("sha256"), 128).filter(|s| is_valid_sha256(s));
            binary.insert(
                target.clone(),
                RegistryBinaryTarget {
                    archive,
                    cmd,
                    sha256,
                },
            );
        }
    }
    let npx = dist
        .get("npx")
        .and_then(Value::as_object)
        .and_then(|o| optional_trimmed(o.get("package"), 256))
        .map(|package| RegistryPackageTarget { package });
    let uvx = dist
        .get("uvx")
        .and_then(Value::as_object)
        .and_then(|o| optional_trimmed(o.get("package"), 256))
        .map(|package| RegistryPackageTarget { package });

    if binary.is_empty() && npx.is_none() && uvx.is_none() {
        return None;
    }

    Some(RegistryAgentEntry {
        id,
        name,
        version,
        description,
        authors,
        license,
        website,
        repository,
        icon,
        binary,
        npx,
        uvx,
    })
}

/// Parses an official ACP Registry JSON document into a validated [`RegistryIndex`].
pub fn parse_registry_index(raw: &str) -> ProviderResult<RegistryIndex> {
    let envelope: RawRegistryEnvelope = serde_json::from_str(raw)?;
    let agents = envelope
        .agents
        .iter()
        .filter_map(parse_raw_agent)
        .take(ACP_REGISTRY_MAX_AGENTS)
        .collect();
    Ok(RegistryIndex {
        version: envelope.version,
        agents,
    })
}

fn resolve_distribution<'a>(
    entry: &'a RegistryAgentEntry,
    host_target: &str,
    has_npm: bool,
    has_uv: bool,
) -> Option<(&'static str, &'static str)> {
    if let Some(bin) = entry.binary.get(host_target) {
        let integrity = if bin.sha256.is_some() {
            "sha256"
        } else {
            "registry"
        };
        return Some(("binary", integrity));
    }
    if entry.npx.is_some() && has_npm {
        return Some(("npx", "registry"));
    }
    if entry.uvx.is_some() && has_uv {
        return Some(("uvx", "registry"));
    }
    None
}

fn search_rank(entry: &RegistryAgentEntry, query_lower: &str) -> Option<u8> {
    if query_lower.is_empty() {
        return Some(0);
    }
    let id_lower = entry.id.to_ascii_lowercase();
    let name_lower = entry.name.to_ascii_lowercase();
    if id_lower == query_lower || name_lower == query_lower {
        return Some(0);
    }
    if id_lower.starts_with(query_lower) || name_lower.starts_with(query_lower) {
        return Some(1);
    }
    if id_lower.contains(query_lower) || name_lower.contains(query_lower) {
        return Some(2);
    }
    if entry.description.to_ascii_lowercase().contains(query_lower)
        || entry
            .authors
            .iter()
            .any(|author| author.to_ascii_lowercase().contains(query_lower))
    {
        return Some(3);
    }
    None
}

/// Searches a parsed [`RegistryIndex`] for agents compatible with `host_target`.
pub fn search_index(
    index: &RegistryIndex,
    query: &str,
    limit: usize,
    host_target: &str,
    has_npm: bool,
    has_uv: bool,
) -> Vec<AcpRegistrySearchAgent> {
    let query_lower = query.trim().to_ascii_lowercase();
    let capped_limit = limit.clamp(1, ACP_REGISTRY_MAX_AGENTS);

    let mut ranked: Vec<(u8, &RegistryAgentEntry, &'static str, &'static str)> = index
        .agents
        .iter()
        .filter_map(|entry| {
            let (distribution, integrity) =
                resolve_distribution(entry, host_target, has_npm, has_uv)?;
            let rank = search_rank(entry, &query_lower)?;
            Some((rank, entry, distribution, integrity))
        })
        .collect();

    ranked.sort_by(|left, right| {
        left.0
            .cmp(&right.0)
            .then_with(|| {
                left.1
                    .name
                    .to_ascii_lowercase()
                    .cmp(&right.1.name.to_ascii_lowercase())
            })
            .then_with(|| left.1.id.cmp(&right.1.id))
    });

    ranked
        .into_iter()
        .take(capped_limit)
        .map(
            |(_, entry, distribution, integrity)| AcpRegistrySearchAgent {
                id: entry.id.clone(),
                name: entry.name.clone(),
                version: entry.version.clone(),
                description: entry.description.clone(),
                authors: entry.authors.clone(),
                license: entry.license.clone(),
                website: entry.website.clone(),
                repository: entry.repository.clone(),
                icon: entry.icon.clone(),
                distribution: distribution.to_string(),
                integrity: integrity.to_string(),
            },
        )
        .collect()
}

fn registry_cache() -> &'static RwLock<Option<(Instant, RegistryIndex)>> {
    static CACHE: OnceLock<RwLock<Option<(Instant, RegistryIndex)>>> = OnceLock::new();
    CACHE.get_or_init(|| RwLock::new(None))
}

async fn fetch_registry_index(force_refresh: bool) -> ProviderResult<RegistryIndex> {
    if !force_refresh {
        let guard = registry_cache().read().await;
        if let Some((fetched_at, index)) = guard.as_ref()
            && fetched_at.elapsed() < REGISTRY_CACHE_TTL
        {
            return Ok(index.clone());
        }
    }

    let client = reqwest::Client::builder()
        .timeout(REGISTRY_FETCH_TIMEOUT)
        .user_agent(format!("Opera/{}", env!("CARGO_PKG_VERSION")))
        .build()?;
    let response = client.get(ACP_REGISTRY_URL).send().await?;
    if !response.status().is_success() {
        return Err(ProviderError::Process {
            provider: "acp-registry".to_string(),
            message: format!(
                "ACP Registry index request returned HTTP {}",
                response.status()
            ),
        });
    }
    let body = response.text().await?;
    let index = parse_registry_index(&body)?;
    let mut guard = registry_cache().write().await;
    *guard = Some((Instant::now(), index.clone()));
    Ok(index)
}

fn host_package_managers() -> (bool, bool) {
    let has_npm = which::which("npm").is_ok() || which::which("npx").is_ok();
    let has_uv = which::which("uv").is_ok() || which::which("uvx").is_ok();
    (has_npm, has_uv)
}

/// Searches the official ACP Registry index, using a 5-minute in-memory cache.
pub async fn search_registry(
    query: &str,
    limit: Option<usize>,
) -> ProviderResult<Vec<AcpRegistrySearchAgent>> {
    let index = fetch_registry_index(false).await?;
    let (has_npm, has_uv) = host_package_managers();
    Ok(search_index(
        &index,
        query,
        limit.unwrap_or(DEFAULT_SEARCH_LIMIT),
        platform_target(),
        has_npm,
        has_uv,
    ))
}

/// Validates and resolves an ACP Registry agent for preparation.
pub async fn prepare_registry_agent(agent_id: &str) -> ProviderResult<AcpRegistryPrepareResult> {
    let trimmed = agent_id.trim();
    if !is_valid_agent_id(trimmed) {
        return Err(ProviderError::InvalidRequest(format!(
            "invalid ACP Registry agent id: {trimmed:?}"
        )));
    }
    let index = fetch_registry_index(true).await?;
    let entry = index
        .agents
        .iter()
        .find(|agent| agent.id == trimmed)
        .ok_or_else(|| {
            ProviderError::InvalidRequest(format!(
                "ACP Registry agent `{trimmed}` was not found in the registry"
            ))
        })?;
    let (has_npm, has_uv) = host_package_managers();
    let (distribution, _) = resolve_distribution(entry, platform_target(), has_npm, has_uv)
        .ok_or_else(|| {
            ProviderError::InvalidRequest(format!(
                "ACP Registry agent `{trimmed}` has no compatible distribution for {}",
                platform_target()
            ))
        })?;
    Ok(AcpRegistryPrepareResult {
        agent_id: entry.id.clone(),
        version: entry.version.clone(),
        distribution: distribution.to_string(),
        prepared: true,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE_REGISTRY: &str = r#"{
        "version": "1.0.0",
        "agents": [
            {
                "id": "amp-acp",
                "name": "Amp",
                "version": "0.13.0",
                "description": "ACP wrapper for Amp",
                "authors": ["tao12345666333"],
                "license": "Apache-2.0",
                "repository": "https://github.com/tao12345666333/amp-acp",
                "icon": "https://cdn.agentclientprotocol.com/registry/v1/latest/amp-acp.svg",
                "distribution": {
                    "binary": {
                        "windows-x86_64": {
                            "archive": "https://example.com/amp.zip",
                            "cmd": "amp-acp.exe",
                            "sha256": "5bb7aad1f40f6a1c41a81dbb566bf550a00a627da41508b035cca8765a1422dd"
                        }
                    }
                }
            },
            {
                "id": "agoragentic-acp",
                "name": "Agoragentic",
                "version": "1.3.0",
                "description": "Agent marketplace",
                "authors": ["ACRE"],
                "distribution": {
                    "npx": {
                        "package": "agoragentic-mcp@1.3.0"
                    }
                }
            },
            {
                "id": "INVALID ID!",
                "name": "Bad Entry",
                "version": "0.1.0",
                "distribution": { "npx": { "package": "bad@0.1.0" } }
            }
        ]
    }"#;

    #[test]
    fn parses_and_searches_official_registry_shape() {
        let index = parse_registry_index(SAMPLE_REGISTRY).expect("parse registry");
        assert_eq!(index.version, "1.0.0");
        assert_eq!(index.agents.len(), 2);

        let all = search_index(&index, "", 20, "windows-x86_64", true, false);
        assert_eq!(all.len(), 2);
        assert_eq!(all[0].id, "agoragentic-acp");
        assert_eq!(all[0].distribution, "npx");
        assert_eq!(all[0].integrity, "registry");
        assert_eq!(all[1].id, "amp-acp");
        assert_eq!(all[1].distribution, "binary");
        assert_eq!(all[1].integrity, "sha256");

        let only_amp = search_index(&index, "amp", 20, "windows-x86_64", false, false);
        assert_eq!(only_amp.len(), 1);
        assert_eq!(only_amp[0].id, "amp-acp");
    }
}
