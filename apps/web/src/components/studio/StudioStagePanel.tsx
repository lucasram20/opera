import { T, useGT } from "gt-react";
import {
  ArrowUpRightIcon,
  CheckIcon,
  Columns2Icon,
  FilmIcon,
  ImageIcon,
  MonitorPlayIcon,
  RefreshCwIcon,
  VideoIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { useComposerDraftStore, type ComposerThreadTarget } from "../../composerDraftStore";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { fetchStudioMediaBlobUrl, type StudioMediaKind } from "./studioApi";
import {
  buildStageActionPrompt,
  getStudioFormat,
  getStudioRecipe,
  getStudioStage,
} from "./studioRecipes";
import { useOperaStudioStore } from "./studioStore";
import { useStudioRuntimeData } from "./useStudioData";

function useStudioMediaPreview(input: {
  readonly shot: string | null;
  readonly kind: StudioMediaKind;
  readonly file: string | null;
}) {
  const requestKey = input.shot && input.file ? `${input.shot}:${input.kind}:${input.file}` : null;
  const [loaded, setLoaded] = useState<{
    readonly key: string;
    readonly url: string | null;
    readonly failed: boolean;
  } | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- loads authenticated media bytes from the studio HTTP server into a revocable object URL
  useEffect(() => {
    if (!requestKey || !input.shot || !input.file) {
      return;
    }
    const controller = new AbortController();
    let activeUrl: string | null = null;

    void fetchStudioMediaBlobUrl({
      shot: input.shot,
      kind: input.kind,
      file: input.file,
      signal: controller.signal,
    }).then((resolved) => {
      if (controller.signal.aborted) {
        if (resolved) URL.revokeObjectURL(resolved);
        return;
      }
      if (!resolved) {
        setLoaded({ key: requestKey, url: null, failed: true });
        return;
      }
      activeUrl = resolved;
      setLoaded({ key: requestKey, url: resolved, failed: false });
    });

    return () => {
      controller.abort();
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [requestKey, input.shot, input.kind, input.file]);

  if (!requestKey || loaded?.key !== requestKey) {
    return { url: null, failed: false };
  }
  return { url: loaded.url, failed: loaded.failed };
}

/**
 * Right-panel Stage Monitor for inspecting rendered 4K test stills (with
 * side-by-side comparison), playing finished MP4 renders, and sending
 * approval/revision directives straight into the composer.
 */
export function StudioStagePanel({
  composerTarget,
  initialShotName,
}: {
  readonly composerTarget?: ComposerThreadTarget | null;
  readonly initialShotName?: string | undefined;
}) {
  const gt = useGT();
  const formatId = useOperaStudioStore((state) => state.formatId);
  const aspect = useOperaStudioStore((state) => state.aspect);
  const selectedRecipeId = useOperaStudioStore((state) => state.selectedRecipeId);
  const selectedShotName = useOperaStudioStore((state) => state.selectedShotName);
  const setSelectedShotName = useOperaStudioStore((state) => state.setSelectedShotName);
  const { shots, loading, refresh } = useStudioRuntimeData();

  const effectiveShotName = initialShotName ?? selectedShotName ?? shots[0]?.name ?? null;
  const activeShot = shots.find((shot) => shot.name === effectiveShotName) ?? shots[0] ?? null;

  const [tab, setTab] = useState<"stills" | "video">("stills");
  const [primaryIndex, setPrimaryIndex] = useState(0);
  const [compareEnabled, setCompareEnabled] = useState(false);

  const activeStill = activeShot?.stills[primaryIndex] ?? activeShot?.stills[0] ?? null;
  const compareStill =
    compareEnabled && activeShot && activeShot.stills.length > 1
      ? (activeShot.stills[primaryIndex === 0 ? 1 : 0] ?? null)
      : null;
  const activeVideo = activeShot?.videos[0] ?? null;

  const primaryMedia = useStudioMediaPreview({
    shot: activeShot?.name ?? null,
    kind: tab === "video" ? "video" : "stills",
    file: tab === "video" ? activeVideo : activeStill,
  });
  const compareMedia = useStudioMediaPreview({
    shot: compareStill ? (activeShot?.name ?? null) : null,
    kind: "stills",
    file: compareStill,
  });

  const injectStagePrompt = (stageIndex: number) => {
    if (!composerTarget) return;
    const prompt = buildStageActionPrompt({
      stage: getStudioStage(stageIndex),
      recipe: getStudioRecipe(selectedRecipeId),
      format: getStudioFormat(formatId),
      aspect,
      shotName: activeShot?.name ?? null,
    });
    useComposerDraftStore.getState().setPrompt(composerTarget, prompt);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-background text-foreground">
      {/* Stage header */}
      <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <MonitorPlayIcon className="size-4 shrink-0 text-warning-foreground" aria-hidden />
          <h2 className="truncate text-sm font-semibold">
            <T>Stage Monitor</T>
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="icon-xs"
            variant="ghost-muted"
            aria-label={gt`Refresh shots`}
            disabled={loading}
            onClick={() => void refresh()}
          >
            <RefreshCwIcon className="size-3.5" aria-hidden />
          </Button>
        </div>
      </div>

      {/* Shot selector strip */}
      {shots.length > 0 ? (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border/50 px-3 py-2">
          {shots.map((shot) => {
            const selected = shot.name === activeShot?.name;
            return (
              <button
                key={shot.name}
                type="button"
                onClick={() => {
                  setSelectedShotName(shot.name);
                  setPrimaryIndex(0);
                  if (shot.videos.length > 0 && shot.stills.length === 0) {
                    setTab("video");
                  }
                }}
                className={cn(
                  "shrink-0 cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  selected
                    ? "border-warning/60 bg-warning-surface text-foreground"
                    : "border-border/50 bg-card/40 text-muted-foreground hover:text-foreground",
                )}
              >
                {shot.name}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Viewport */}
      {activeShot === null ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
          <FilmIcon className="size-7 text-muted-foreground/60" aria-hidden />
          <p className="text-sm font-medium text-foreground">
            <T>No rendered shots yet</T>
          </p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            <T>
              Pick a recipe in the Blender Studio Bench and ask your agent to render a 4K test still
              or final MP4. Shots saved to Downloads appear here automatically.
            </T>
          </p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Sub-toolbar: stills vs MP4 + side-by-side compare */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 px-3 py-1.5">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTab("stills")}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  tab === "stills"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <ImageIcon className="size-3.5" aria-hidden />
                <span>{`${gt`Stills`} (${activeShot.stills.length})`}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("video")}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  tab === "video"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <VideoIcon className="size-3.5" aria-hidden />
                <span>{`${gt`Video`} (${activeShot.videos.length})`}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {tab === "stills" && activeShot.stills.length > 1 ? (
                <Button
                  type="button"
                  size="micro"
                  variant={compareEnabled ? "secondary" : "ghost-muted"}
                  onClick={() => setCompareEnabled((value) => !value)}
                >
                  <Columns2Icon className="size-3" aria-hidden />
                  <T>Compare</T>
                </Button>
              ) : null}
              <span className="font-mono text-2xs text-muted-foreground tabular-nums">
                {activeShot.hasBlend
                  ? gt`${{ frames: activeShot.frameCount }}f · .blend`
                  : gt`${{ frames: activeShot.frameCount }}f`}
              </span>
            </div>
          </div>

          {/* Media canvas */}
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto scrollbar-gutter-both bg-black/50 p-3">
            {tab === "video" ? (
              activeVideo && primaryMedia.url ? (
                <video
                  key={primaryMedia.url}
                  src={primaryMedia.url}
                  controls
                  playsInline
                  className="max-h-full max-w-full rounded-lg border border-border/50 bg-black"
                />
              ) : (
                <p className="text-xs text-muted-foreground">
                  {primaryMedia.failed
                    ? gt`Could not load video preview.`
                    : gt`No MP4 rendered for this shot yet.`}
                </p>
              )
            ) : activeStill && primaryMedia.url ? (
              <div
                className={cn(
                  "grid max-h-full w-full gap-2",
                  compareMedia.url ? "grid-cols-2" : "grid-cols-1",
                )}
              >
                <figure className="flex flex-col items-center gap-1">
                  <img
                    src={primaryMedia.url}
                    alt={activeStill}
                    className="max-h-[60vh] max-w-full rounded-lg border border-border/50 object-contain"
                  />
                  <figcaption className="font-mono text-3xs text-muted-foreground">
                    {activeStill}
                  </figcaption>
                </figure>
                {compareMedia.url && compareStill ? (
                  <figure className="flex flex-col items-center gap-1">
                    <img
                      src={compareMedia.url}
                      alt={compareStill}
                      className="max-h-[60vh] max-w-full rounded-lg border border-border/50 object-contain"
                    />
                    <figcaption className="font-mono text-3xs text-muted-foreground">
                      {compareStill}
                    </figcaption>
                  </figure>
                ) : null}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {primaryMedia.failed
                  ? gt`Could not load still image.`
                  : gt`No 4K test stills in this shot folder yet.`}
              </p>
            )}
          </div>

          {/* Still selector strip */}
          {tab === "stills" && activeShot.stills.length > 1 ? (
            <div className="flex items-center gap-1 overflow-x-auto border-t border-border/50 px-3 py-1.5">
              {activeShot.stills.map((file, index) => (
                <button
                  key={file}
                  type="button"
                  onClick={() => setPrimaryIndex(index)}
                  className={cn(
                    "shrink-0 cursor-pointer rounded-sm border px-2 py-0.5 font-mono text-3xs transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    index === primaryIndex
                      ? "border-warning/60 bg-warning-surface text-foreground"
                      : "border-border/40 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {file}
                </button>
              ))}
            </div>
          ) : null}

          {/* Quick studio approval / render actions */}
          {composerTarget ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-3 py-2">
              <Button
                type="button"
                size="compact"
                variant="outline"
                onClick={() => injectStagePrompt(4)}
              >
                <ArrowUpRightIcon className="size-3.5" aria-hidden />
                <T>New 4K test still</T>
              </Button>
              <Button
                type="button"
                size="compact"
                variant="default"
                onClick={() => injectStagePrompt(5)}
              >
                <CheckIcon className="size-3.5" aria-hidden />
                <T>Approve still & render MP4</T>
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
