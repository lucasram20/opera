//! Kiro driver: dynamically detects the installed `kiro-cli` binary, version,
//! authentication status (`kiro-cli whoami --format json`), live account models
//! (`kiro-cli chat --list-models --format json`), and live ACP v3 config options
//! (`_kiro/config/template`), and drives `kiro-cli acp --agent-engine=v3 --auth-method=cli`.

use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::time::{Duration, Instant};

use async_trait::async_trait;
use serde::Deserialize;
use serde_json::{Value, json};
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::sync::{Mutex, mpsc};

use crate::adapter::{
    ModelOptionSpec, PermissionDecision, ProviderAdapter, ProviderCapabilities, ProviderDescriptor,
    ProviderDriverKind, ProviderEvent, ProviderModelInfo, ProviderSessionHandle, RuntimeMode,
    SessionStartRequest, TurnRequest,
};
use crate::error::ProviderResult;

use super::process::{
    ACP_CONFIG_REQUEST_ID_MIN, ACP_SESSION_REQUEST_ID, AcpLiteParser, BinaryResolver, FrameContext,
    FrameParser, SpawnSpec, StdioDriver, StdioProtocol, acp_cancel_frames, acp_initialize_frame,
    acp_permission_posture, acp_permission_reply, acp_prelude_frames, acp_prompt_frame,
    acp_set_config_option_frame, configure_no_window, effective_launch_args, protocol_error,
    resolve_program_for, str_args,
};

const KIRO_KIND: ProviderDriverKind = ProviderDriverKind::Kiro;
const KIRO_WHOAMI_TIMEOUT: Duration = Duration::from_secs(3);
const KIRO_LIST_MODELS_TIMEOUT: Duration = Duration::from_secs(5);
const KIRO_TEMPLATE_TIMEOUT: Duration = Duration::from_secs(3);
const KIRO_PROBE_CACHE_TTL: Duration = Duration::from_secs(60);

const KIRO_AUTOPILOT_CONFIG_ID: &str = "autopilot";
const KIRO_MODE_CONFIG_ID: &str = "mode";
const KIRO_MODEL_CONFIG_ID: &str = "model";
const KIRO_EFFORT_CONFIG_ID: &str = "effortLevel";

/// Construction options for the Kiro driver.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct KiroConfig {
    /// Explicit `kiro-cli` executable path (bypasses PATH lookup).
    pub binary_path: Option<PathBuf>,
    /// Extra CLI arguments appended to the ACP arguments.
    pub launch_args: Vec<String>,
}

impl KiroConfig {
    /// Pins an explicit executable path.
    pub fn with_binary_path(mut self, path: PathBuf) -> Self {
        self.binary_path = Some(path);
        self
    }

    /// Appends extra CLI arguments.
    pub fn with_launch_args(mut self, launch_args: Vec<String>) -> Self {
        self.launch_args = launch_args;
        self
    }
}

/// Returns the Kiro `autopilot` session config option value for a runtime mode.
///
/// Autopilot is enabled only for an explicit full-access posture, so every tool
/// prompt keeps reaching Opera permission arbitration otherwise.
pub fn kiro_autopilot_value(runtime_mode: RuntimeMode) -> &'static str {
    match runtime_mode {
        RuntimeMode::FullAccess => "on",
        _ => "off",
    }
}

/// Builds the `kiro-cli` ACP v3 argument list for one session.
///
/// Kiro V3 rejects v2 launch flags (such as `--model` or `--autopilot`);
/// `autopilot`, `mode`, `model`, and `effortLevel` are configured per session
/// via ACP `session/set_config_option`.
pub fn build_kiro_session_args(_runtime_mode: RuntimeMode, launch_args: &[String]) -> Vec<String> {
    let mut args = str_args(&["acp", "--agent-engine=v3", "--auth-method=cli"]);
    args.extend_from_slice(launch_args);
    args
}

/// Authentication state parsed from `kiro-cli whoami --format json`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum KiroAuthProbe {
    Authenticated,
    Unauthenticated,
    Unknown,
}

/// Parses `kiro-cli whoami --format json` output (`{"account":null}` with non-zero exit means signed out).
pub fn parse_kiro_whoami(exit_ok: bool, stdout: &str, has_api_key_env: bool) -> KiroAuthProbe {
    if has_api_key_env {
        return KiroAuthProbe::Authenticated;
    }
    if !exit_ok {
        return if stdout.contains("\"account\":null") || stdout.contains("\"account\": null") {
            KiroAuthProbe::Unauthenticated
        } else {
            KiroAuthProbe::Unknown
        };
    }
    KiroAuthProbe::Authenticated
}

#[derive(Debug, Deserialize)]
struct KiroModelListResponse {
    #[serde(default)]
    models: Vec<KiroListedModel>,
    default_model: Option<String>,
}

#[derive(Debug, Deserialize)]
struct KiroListedModel {
    model_id: String,
    model_name: Option<String>,
    context_window_tokens: Option<u64>,
    #[serde(default)]
    effort_levels: Vec<String>,
    #[serde(default)]
    supported_effort_levels: Vec<String>,
    default_effort: Option<String>,
    default_effort_level: Option<String>,
}

/// Parses `kiro-cli chat --list-models --format json` into normalized provider models
/// using only the models and capabilities reported by the live `kiro-cli`.
pub fn parse_kiro_models_json(raw: &str) -> Option<Vec<ProviderModelInfo>> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }
    let parsed: KiroModelListResponse = serde_json::from_str(trimmed).ok()?;
    if parsed.models.is_empty() {
        return None;
    }
    let default_id = parsed
        .default_model
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let mut ordered: Vec<ProviderModelInfo> = Vec::with_capacity(parsed.models.len());
    let mut default_entry: Option<ProviderModelInfo> = None;

    for entry in parsed.models {
        let id = entry.model_id.trim().to_string();
        if id.is_empty() {
            continue;
        }
        let label = entry
            .model_name
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(ToString::to_string)
            .or_else(|| Some(id.clone()));

        let mut options = Vec::new();
        let reported_efforts: Vec<String> = if !entry.effort_levels.is_empty() {
            entry.effort_levels
        } else {
            entry.supported_effort_levels
        }
        .into_iter()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect();
        if !reported_efforts.is_empty() {
            let default_effort = entry
                .default_effort
                .or(entry.default_effort_level)
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty() && reported_efforts.contains(s));
            options.push(ModelOptionSpec {
                id: "reasoningEffort".to_string(),
                values: reported_efforts,
                default: default_effort,
            });
        }

        let info = ProviderModelInfo {
            id: id.clone(),
            label,
            context_window: entry.context_window_tokens.filter(|&v| v > 0),
            options,
            supports_images: true,
            supports_streaming: true,
            ..ProviderModelInfo::default()
        };
        if default_id == Some(id.as_str()) && default_entry.is_none() {
            default_entry = Some(info);
        } else {
            ordered.push(info);
        }
    }

    if let Some(first) = default_entry {
        ordered.insert(0, first);
    }
    if ordered.is_empty() {
        None
    } else {
        Some(ordered)
    }
}

/// Parses live `configOptions` returned by Kiro's `_kiro/config/template` ACP request.
pub fn parse_kiro_config_template(result: &Value) -> Vec<ModelOptionSpec> {
    let Some(config_options) = result.get("configOptions").and_then(Value::as_array) else {
        return Vec::new();
    };
    let mut specs = Vec::new();
    for opt in config_options {
        let Some(id) = opt.get("id").and_then(Value::as_str).map(str::trim) else {
            continue;
        };
        if opt.get("type").and_then(Value::as_str) != Some("select") {
            continue;
        }
        if !matches!(id, KIRO_MODE_CONFIG_ID | KIRO_EFFORT_CONFIG_ID) {
            continue;
        }
        let values: Vec<String> = opt
            .get("options")
            .and_then(Value::as_array)
            .map(|arr| {
                arr.iter()
                    .filter_map(|choice| choice.get("value").and_then(Value::as_str))
                    .map(str::trim)
                    .filter(|v| !v.is_empty())
                    .map(ToString::to_string)
                    .collect()
            })
            .unwrap_or_default();
        if values.len() < 2 {
            continue;
        }
        let default = opt
            .get("currentValue")
            .and_then(Value::as_str)
            .map(str::trim)
            .filter(|v| !v.is_empty() && values.iter().any(|item| item == v))
            .map(ToString::to_string);
        let mapped_id = if id == KIRO_EFFORT_CONFIG_ID {
            "reasoningEffort"
        } else {
            id
        };
        specs.push(ModelOptionSpec {
            id: mapped_id.to_string(),
            values,
            default,
        });
    }
    specs
}

async fn run_kiro_probe_command(
    program: &Path,
    args: &[&str],
    timeout: Duration,
) -> Option<(bool, String)> {
    let mut command = tokio::process::Command::new(program);
    configure_no_window(&mut command);
    command
        .args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true);
    match tokio::time::timeout(timeout, command.output()).await {
        Ok(Ok(output)) => {
            let stdout = String::from_utf8_lossy(&output.stdout).into_owned();
            Some((output.status.success(), stdout))
        }
        _ => None,
    }
}

/// Queries the live `kiro-cli` ACP v3 process with `initialize` + `_kiro/config/template`
/// (no `session/new`, so no MCP server or stored session is created) to discover
/// the user's current Kiro modes/agents and any advertised template options.
async fn probe_kiro_config_template(program: &Path) -> Vec<ModelOptionSpec> {
    let mut command = tokio::process::Command::new(program);
    configure_no_window(&mut command);
    command
        .args(["acp", "--agent-engine=v3", "--auth-method=cli"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true);
    let Ok(mut child) = command.spawn() else {
        return Vec::new();
    };
    let (Some(mut stdin), Some(stdout)) = (child.stdin.take(), child.stdout.take()) else {
        let _ = child.start_kill();
        return Vec::new();
    };
    let mut lines = BufReader::new(stdout).lines();

    let init = acp_initialize_frame(1, "opera-probe", env!("CARGO_PKG_VERSION"));
    let template_req = json!({
        "jsonrpc": "2.0",
        "id": 2,
        "method": "_kiro/config/template",
        "params": {},
    });

    let probe_future = async {
        let init_line = serde_json::to_string(&init).ok()?;
        stdin.write_all(init_line.as_bytes()).await.ok()?;
        stdin.write_all(b"\n").await.ok()?;
        stdin.flush().await.ok()?;

        let mut sent_template = false;
        while let Ok(Some(line)) = lines.next_line().await {
            let Ok(frame) = serde_json::from_str::<Value>(line.trim()) else {
                continue;
            };
            if frame.get("method").is_some() {
                continue;
            }
            let id = frame.get("id").and_then(Value::as_u64);
            if !sent_template && id == Some(1) {
                let tpl_line = serde_json::to_string(&template_req).ok()?;
                stdin.write_all(tpl_line.as_bytes()).await.ok()?;
                stdin.write_all(b"\n").await.ok()?;
                stdin.flush().await.ok()?;
                sent_template = true;
            } else if id == Some(2) {
                return frame.get("result").map(parse_kiro_config_template);
            }
        }
        None
    };

    let options = tokio::time::timeout(KIRO_TEMPLATE_TIMEOUT, probe_future)
        .await
        .ok()
        .flatten()
        .unwrap_or_default();
    let _ = child.start_kill();
    let _ = child.wait().await;
    options
}

/// Kiro ACP protocol implementation.
pub struct KiroProtocol {
    resolver: BinaryResolver,
    launch_args: Vec<String>,
}

impl KiroProtocol {
    /// Creates a protocol from driver configuration.
    pub fn new(config: KiroConfig) -> Self {
        let mut resolver = BinaryResolver::new("kiro-cli").with_candidate("kiro");
        if let Some(path) = config.binary_path {
            resolver = resolver.with_explicit_path(path);
        }
        Self {
            resolver,
            launch_args: config.launch_args,
        }
    }
}

impl StdioProtocol for KiroProtocol {
    fn driver_kind(&self) -> ProviderDriverKind {
        KIRO_KIND
    }

    fn display_name(&self) -> String {
        "Kiro".to_string()
    }

    fn resolver(&self) -> &BinaryResolver {
        &self.resolver
    }

    fn capabilities(&self) -> ProviderCapabilities {
        ProviderCapabilities {
            streaming: true,
            tool_calls: true,
            mcp_stdio_bridge: true,
            session_resume: true,
            session_list: true,
            slash_commands: true,
            permission_arbitration: true,
            images: true,
            supports_acp_v2: true,
        }
    }

    fn runtime_modes(&self) -> Vec<RuntimeMode> {
        vec![RuntimeMode::ApprovalRequired, RuntimeMode::FullAccess]
    }

    fn models(&self) -> Vec<ProviderModelInfo> {
        // Real models are always discovered live from the installed `kiro-cli`.
        Vec::new()
    }

    fn constraints(&self) -> Vec<String> {
        vec!["requires an authenticated `kiro-cli` on PATH".to_string()]
    }

    fn spawn_spec(&self, request: &SessionStartRequest) -> ProviderResult<SpawnSpec> {
        let program = resolve_program_for(&self.resolver, &request.options)?;
        let launch_args = effective_launch_args(&self.launch_args, &request.options);
        Ok(SpawnSpec::new(program)
            .args(build_kiro_session_args(request.runtime_mode, &launch_args))
            .with_cwd(request.cwd.clone())
            .with_env(&request.env))
    }

    fn prelude_frames(&self, request: &SessionStartRequest) -> ProviderResult<Vec<Value>> {
        acp_prelude_frames(request)
    }

    fn post_handshake_frames(
        &self,
        request: &SessionStartRequest,
        external_session_id: Option<&str>,
    ) -> ProviderResult<Vec<Value>> {
        let Some(session_id) = external_session_id else {
            return Ok(Vec::new());
        };
        let mut frames = Vec::new();
        let mut next_id = ACP_CONFIG_REQUEST_ID_MIN;

        frames.push(acp_set_config_option_frame(
            next_id,
            session_id,
            KIRO_AUTOPILOT_CONFIG_ID,
            kiro_autopilot_value(request.runtime_mode),
        ));
        next_id += 1;

        if let Some(mode) = request
            .options
            .get(KIRO_MODE_CONFIG_ID)
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
        {
            frames.push(acp_set_config_option_frame(
                next_id,
                session_id,
                KIRO_MODE_CONFIG_ID,
                mode,
            ));
            next_id += 1;
        }

        if let Some(model) = request
            .model
            .as_deref()
            .map(str::trim)
            .filter(|m| !m.is_empty() && *m != "default")
        {
            frames.push(acp_set_config_option_frame(
                next_id,
                session_id,
                KIRO_MODEL_CONFIG_ID,
                model,
            ));
        }

        Ok(frames)
    }

    fn needs_handshake(&self) -> bool {
        true
    }

    fn prompt_frames(
        &self,
        request: &TurnRequest,
        external_session_id: Option<&str>,
    ) -> ProviderResult<Vec<Value>> {
        let Some(session_id) = external_session_id else {
            return Err(protocol_error(
                KIRO_KIND,
                "ACP prompt requires a negotiated session id",
            ));
        };
        let mut frames = Vec::new();
        let mut next_config_id = ACP_CONFIG_REQUEST_ID_MIN + 10;

        if let Some(model) = request
            .model
            .as_deref()
            .map(str::trim)
            .filter(|m| !m.is_empty() && *m != "default")
        {
            frames.push(acp_set_config_option_frame(
                next_config_id,
                session_id,
                KIRO_MODEL_CONFIG_ID,
                model,
            ));
            next_config_id += 1;
        }

        if let Some(effort) = request
            .options
            .get("reasoningEffort")
            .or_else(|| request.options.get("effort"))
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
        {
            frames.push(acp_set_config_option_frame(
                next_config_id,
                session_id,
                KIRO_EFFORT_CONFIG_ID,
                effort,
            ));
        }

        frames.push(acp_prompt_frame(
            ACP_SESSION_REQUEST_ID + 1,
            session_id,
            &request.prompt,
        ));
        Ok(frames)
    }

    fn interrupt_frames(
        &self,
        _turn_id: &str,
        external_session_id: Option<&str>,
    ) -> ProviderResult<Vec<Value>> {
        Ok(acp_cancel_frames(external_session_id))
    }

    fn permission_frame(
        &self,
        request_id: &str,
        decision: &PermissionDecision,
    ) -> ProviderResult<Value> {
        Ok(acp_permission_reply(request_id, decision))
    }

    fn parser(&self) -> Box<dyn FrameParser> {
        Box::new(AcpLiteParser::new(KIRO_KIND))
    }
}

/// Direct native Kiro driver.
pub struct KiroDriver {
    engine: StdioDriver,
    probe_cache: Mutex<Option<(Instant, ProviderDescriptor)>>,
}

impl KiroDriver {
    /// Creates a driver using PATH discovery for `kiro-cli`.
    pub fn new(provider_instance_id: impl Into<String>) -> Self {
        Self::with_config(provider_instance_id, KiroConfig::default())
    }

    /// Creates a driver from explicit configuration.
    pub fn with_config(provider_instance_id: impl Into<String>, config: KiroConfig) -> Self {
        Self {
            engine: StdioDriver::new(
                provider_instance_id,
                std::sync::Arc::new(KiroProtocol::new(config)),
            ),
            probe_cache: Mutex::new(None),
        }
    }

    /// Returns the protocol for parser and argument assertions.
    pub fn protocol(config: KiroConfig) -> KiroProtocol {
        KiroProtocol::new(config)
    }

    /// Returns the underlying engine.
    pub fn engine(&self) -> &StdioDriver {
        &self.engine
    }
}

#[async_trait]
impl ProviderAdapter for KiroDriver {
    fn provider_instance_id(&self) -> &str {
        ProviderAdapter::provider_instance_id(&self.engine)
    }

    fn driver_kind(&self) -> ProviderDriverKind {
        ProviderAdapter::driver_kind(&self.engine)
    }

    async fn probe(&self) -> ProviderResult<ProviderDescriptor> {
        {
            let guard = self.probe_cache.lock().await;
            if let Some((probed_at, cached)) = guard.as_ref()
                && probed_at.elapsed() < KIRO_PROBE_CACHE_TTL
            {
                return Ok(cached.clone());
            }
        }

        let mut descriptor = ProviderAdapter::probe(&self.engine).await?;
        let Some(program) = descriptor.executable_path.clone() else {
            return Ok(descriptor);
        };
        if !descriptor.available {
            return Ok(descriptor);
        }

        let has_api_key = std::env::var("KIRO_API_KEY")
            .ok()
            .is_some_and(|v| !v.trim().is_empty());
        let whoami = run_kiro_probe_command(
            &program,
            &["whoami", "--format", "json"],
            KIRO_WHOAMI_TIMEOUT,
        )
        .await;
        let auth = match whoami {
            Some((ok, ref stdout)) => parse_kiro_whoami(ok, stdout, has_api_key),
            None => {
                if has_api_key {
                    KiroAuthProbe::Authenticated
                } else {
                    KiroAuthProbe::Unknown
                }
            }
        };

        if auth == KiroAuthProbe::Unauthenticated {
            descriptor.constraints.push(
                "unauthenticated: Kiro CLI is installed but not signed in. Run `kiro-cli login`."
                    .to_string(),
            );
            let mut guard = self.probe_cache.lock().await;
            *guard = Some((Instant::now(), descriptor.clone()));
            return Ok(descriptor);
        }

        if auth == KiroAuthProbe::Authenticated {
            let (listed_output, template_options) = tokio::join!(
                run_kiro_probe_command(
                    &program,
                    &["chat", "--list-models", "--format", "json"],
                    KIRO_LIST_MODELS_TIMEOUT,
                ),
                probe_kiro_config_template(&program),
            );
            if let Some((true, stdout)) = listed_output
                && let Some(mut models) = parse_kiro_models_json(&stdout)
            {
                if !template_options.is_empty() {
                    for model in &mut models {
                        for opt in &template_options {
                            if !model.options.iter().any(|existing| existing.id == opt.id) {
                                model.options.push(opt.clone());
                            }
                        }
                    }
                }
                descriptor.models = models;
            }
        }

        let mut guard = self.probe_cache.lock().await;
        *guard = Some((Instant::now(), descriptor.clone()));
        Ok(descriptor)
    }

    async fn start_session(
        &self,
        request: SessionStartRequest,
        events: mpsc::Sender<ProviderEvent>,
    ) -> ProviderResult<ProviderSessionHandle> {
        ProviderAdapter::start_session(&self.engine, request, events).await
    }

    async fn run_turn(
        &self,
        request: TurnRequest,
        events: mpsc::Sender<ProviderEvent>,
    ) -> ProviderResult<()> {
        ProviderAdapter::run_turn(&self.engine, request, events).await
    }

    async fn respond_permission(
        &self,
        session_id: &str,
        decision: PermissionDecision,
    ) -> ProviderResult<()> {
        ProviderAdapter::respond_permission(&self.engine, session_id, decision).await
    }

    async fn interrupt_turn(&self, session_id: &str, turn_id: &str) -> ProviderResult<()> {
        ProviderAdapter::interrupt_turn(&self.engine, session_id, turn_id).await
    }

    async fn close_session(&self, session_id: &str) -> ProviderResult<()> {
        ProviderAdapter::close_session(&self.engine, session_id).await
    }
}

/// Reports the ACP permission posture Kiro sessions are launched with.
pub fn kiro_permission_posture(runtime_mode: RuntimeMode) -> &'static str {
    acp_permission_posture(runtime_mode)
}

/// Parses one ACP-shaped Kiro frame, exposed for protocol tests.
pub fn parse_kiro_frame(frame: &Value, turn_id: &str) -> ProviderResult<Vec<ProviderEvent>> {
    let mut parser = AcpLiteParser::new(KIRO_KIND);
    parser.parse_frame(
        frame,
        &FrameContext {
            session_id: "kiro-test-session",
            turn_id,
        },
    )
}
