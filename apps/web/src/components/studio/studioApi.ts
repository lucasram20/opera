import { PRIMARY_LOCAL_ENVIRONMENT_ID } from "@t3tools/contracts";

import { readDesktopPrimaryBearerToken } from "../../environments/primary/desktopAuth";

export interface StudioStatusResponse {
  readonly blenderInstalled: boolean;
  readonly blenderPath: string | null;
  readonly blenderMcpInstalled: boolean;
  readonly blenderMcpPath: string | null;
  readonly skillPublished: boolean;
  readonly skillPath: string | null;
  readonly outputRoot: string | null;
}

export interface StudioShotSummary {
  readonly name: string;
  readonly modifiedAtMs: number;
  readonly hasBlend: boolean;
  readonly blendFile: string | null;
  readonly frameCount: number;
  readonly stills: readonly string[];
  readonly videos: readonly string[];
}

export interface StudioShotsResponse {
  readonly outputRoot: string | null;
  readonly shots: readonly StudioShotSummary[];
}

export type StudioMediaKind = "stills" | "frames" | "video";

function resolveStudioBaseUrl(): string {
  if (typeof window === "undefined") return "";
  const bootstraps = window.desktopBridge?.getLocalEnvironmentBootstraps?.() ?? [];
  const primary = bootstraps.find((entry) => entry.id === PRIMARY_LOCAL_ENVIRONMENT_ID);
  if (primary?.httpBaseUrl) {
    return primary.httpBaseUrl.replace(/\/+$/, "");
  }
  return window.location.origin.replace(/\/+$/, "");
}

async function studioFetch(path: string, signal?: AbortSignal): Promise<Response | null> {
  const baseUrl = resolveStudioBaseUrl();
  if (!baseUrl) return null;

  const headers = new Headers();
  const bearer = await readDesktopPrimaryBearerToken().catch(() => null);
  if (bearer) {
    headers.set("Authorization", `Bearer ${bearer}`);
  }

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method: "GET",
      headers,
      credentials: bearer ? "omit" : "include",
      ...(signal !== undefined ? { signal } : {}),
    });
    if (response.status === 404 || response.status === 401 || response.status === 403) {
      return null;
    }
    if (!response.ok) return null;
    return response;
  } catch {
    return null;
  }
}

export async function fetchStudioStatus(
  signal?: AbortSignal,
): Promise<StudioStatusResponse | null> {
  const response = await studioFetch("/api/studio/status", signal);
  if (!response) return null;
  try {
    return (await response.json()) as StudioStatusResponse;
  } catch {
    return null;
  }
}

export async function fetchStudioShots(
  limit = 30,
  signal?: AbortSignal,
): Promise<StudioShotsResponse | null> {
  const response = await studioFetch(`/api/studio/shots?limit=${limit}`, signal);
  if (!response) return null;
  try {
    return (await response.json()) as StudioShotsResponse;
  } catch {
    return null;
  }
}

export async function fetchStudioMediaBlobUrl(input: {
  readonly shot: string;
  readonly kind: StudioMediaKind;
  readonly file: string;
  readonly signal?: AbortSignal;
}): Promise<string | null> {
  const encodedShot = encodeURIComponent(input.shot);
  const encodedKind = encodeURIComponent(input.kind);
  const encodedFile = encodeURIComponent(input.file);
  const response = await studioFetch(
    `/api/studio/media/${encodedShot}/${encodedKind}/${encodedFile}`,
    input.signal,
  );
  if (!response) return null;
  try {
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}
