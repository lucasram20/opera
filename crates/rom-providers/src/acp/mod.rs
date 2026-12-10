//! Native Rust ACP v1/v2 JSON-RPC stdio/NDJSON adapter (Mistral Vibe, ACP Registry, local ACP).
//!
//! - [`protocol`] — JSON-RPC 2.0 NDJSON framing, ACP generation negotiation,
//!   permission option arbitration, and MCP stdio bridge payload shapes.
//! - [`adapter`] — [`AcpProviderAdapter`], which owns exactly one agent child
//!   process and demultiplexes its frames into normalized provider events.
//! - [`installer`] — SHA-256 verified managed installs under
//!   `<rom-home>/tools/<agent-id>/<version>/`.

pub mod adapter;
pub mod installer;
pub mod protocol;
pub mod registry;

pub use adapter::{AcpAdapterConfig, AcpProviderAdapter};
pub use installer::{
    ManagedInstallLayout, TOOLS_DIR_NAME, activate_staged, download_and_install, install_bytes,
    platform_target, sha256_file_hex, sha256_hex, uninstall_version, verify_bytes_sha256,
    verify_file_sha256,
};
pub use protocol::*;
pub use registry::{
    ACP_REGISTRY_MAX_AGENTS, ACP_REGISTRY_URL, AcpRegistryPrepareResult, AcpRegistrySearchAgent,
    parse_registry_index, prepare_registry_agent, search_index, search_registry,
};
