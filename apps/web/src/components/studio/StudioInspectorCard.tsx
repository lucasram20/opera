import type { ScopedThreadRef } from "@t3tools/contracts";
import { T, useGT } from "gt-react";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ClapperboardIcon,
  Code2Icon,
  FilmIcon,
  FolderOpenIcon,
  ImageIcon,
  MonitorPlayIcon,
  RefreshCwIcon,
  VideoIcon,
} from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";
import { ThreadDetailsCard } from "../chat/ThreadDetailsCard";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { getStudioFormat, getStudioRecipe, resolveStudioResolution } from "./studioRecipes";
import { useOperaStudioStore } from "./studioStore";
import { useStudioRuntimeData } from "./useStudioData";

/**
 * Floating Cinema Darkroom inspector card shown in Studio Mode in place of
 * Romulus's coding ThreadDetailsPanel (`Open in Cursor`, `Actions`, git branch).
 */
export function StudioInspectorCard({
  threadRef,
  anchor,
  handle,
  onOpenStageMonitor,
}: {
  readonly threadRef: ScopedThreadRef;
  readonly anchor: ComponentProps<typeof ThreadDetailsCard>["anchor"];
  readonly handle: ComponentProps<typeof ThreadDetailsCard>["handle"];
  readonly onOpenStageMonitor: (shotName?: string) => void;
}) {
  const gt = useGT();
  const formatId = useOperaStudioStore((state) => state.formatId);
  const aspect = useOperaStudioStore((state) => state.aspect);
  const selectedRecipeId = useOperaStudioStore((state) => state.selectedRecipeId);
  const toggleWorkspaceMode = useOperaStudioStore((state) => state.toggleWorkspaceMode);
  const setSelectedShotName = useOperaStudioStore((state) => state.setSelectedShotName);

  const { status, shots, outputRoot, loading, bridgeAvailable, refresh } = useStudioRuntimeData();

  const format = getStudioFormat(formatId);
  const recipe = getStudioRecipe(selectedRecipeId);
  const resolution = resolveStudioResolution(aspect);
  const recentShots = shots.slice(0, 6);

  const handleOpenShot = (shotName: string) => {
    setSelectedShotName(shotName);
    onOpenStageMonitor(shotName);
  };

  return (
    <ThreadDetailsCard
      threadRef={threadRef}
      anchor={anchor}
      handle={handle}
      contentKey={`studio:${formatId}:${aspect}:${selectedRecipeId}:${recentShots.length}:${status?.blenderInstalled ? "1" : "0"}`}
    >
      {() => (
        <div className="w-64 divide-y divide-border/50 text-xs">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <ClapperboardIcon className="size-3.5 shrink-0 text-warning-foreground" aria-hidden />
              <span className="truncate font-semibold text-foreground">
                <T>Studio Inspector</T>
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon-xs"
                variant="ghost-muted"
                aria-label={gt`Refresh studio status`}
                disabled={loading}
                onClick={() => void refresh()}
              >
                <RefreshCwIcon className="size-3.5" aria-hidden />
              </Button>
              <SharedTooltipTrigger
                render={
                  <Button
                    type="button"
                    size="micro"
                    variant="ghost-muted"
                    onClick={toggleWorkspaceMode}
                  />
                }
                label={gt`Switch to Dev Mode`}
              >
                <Code2Icon className="size-3" aria-hidden />
                <T>Dev</T>
              </SharedTooltipTrigger>
            </div>
          </div>

          {/* Engine & MCP readiness */}
          <div className="space-y-1.5 px-3 py-2.5">
            <StatusRow
              label={gt`Blender`}
              ok={Boolean(status?.blenderInstalled)}
              detail={
                !bridgeAvailable
                  ? gt`Checking…`
                  : status?.blenderInstalled
                    ? gt`Detected`
                    : gt`Not found`
              }
            />
            <StatusRow
              label={gt`Blender MCP`}
              ok={Boolean(status?.blenderMcpInstalled)}
              detail={
                !bridgeAvailable
                  ? gt`Checking…`
                  : status?.blenderMcpInstalled
                    ? gt`Injected`
                    : gt`Install blender-mcp`
              }
            />
            <StatusRow
              label={gt`finn-x-blender-mcp`}
              ok={Boolean(status?.skillPublished)}
              detail={
                !bridgeAvailable
                  ? gt`Embedded`
                  : status?.skillPublished
                    ? gt`Published`
                    : gt`Missing skill`
              }
            />
          </div>

          {/* Active Shot Spec */}
          <div className="space-y-1 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                <T>Active recipe</T>
              </span>
              <span className="truncate font-medium text-foreground">{recipe.name}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                <T>Frame</T>
              </span>
              <span className="font-mono text-2xs text-foreground tabular-nums">
                {`${aspect} · ${resolution.label}`}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                <T>Timing</T>
              </span>
              <span className="font-mono text-2xs text-foreground tabular-nums">
                {gt`${{ length: format.lengthLabel }} · ${{ fps: format.fps }} fps`}
              </span>
            </div>
            {outputRoot ? (
              <SharedTooltipTrigger
                render={
                  <div className="flex items-center gap-1.5 pt-1 text-2xs text-muted-foreground" />
                }
                label={outputRoot}
              >
                <FolderOpenIcon className="size-3 shrink-0" aria-hidden />
                <span className="truncate font-mono">{outputRoot}</span>
              </SharedTooltipTrigger>
            ) : null}
          </div>

          {/* Recent Shot Outputs */}
          <div className="px-3 py-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-medium text-foreground">
                <T>Recent shots</T>
              </span>
              <Button
                type="button"
                size="micro"
                variant="ghost-muted"
                onClick={() => onOpenStageMonitor()}
              >
                <MonitorPlayIcon className="size-3" aria-hidden />
                <T>Stage</T>
              </Button>
            </div>

            {recentShots.length === 0 ? (
              <p className="py-1 text-2xs leading-relaxed text-muted-foreground">
                <T>
                  Rendered stills, frame sequences, and 4K MP4s saved in your Downloads folder
                  appear here.
                </T>
              </p>
            ) : (
              <ul className="space-y-1">
                {recentShots.map((shot) => (
                  <li key={shot.name}>
                    <button
                      type="button"
                      onClick={() => handleOpenShot(shot.name)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted/50 outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <span className="min-w-0 truncate font-medium text-foreground">
                        {shot.name}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 font-mono text-3xs text-muted-foreground tabular-nums">
                        {shot.stills.length > 0 ? (
                          <span className="inline-flex items-center gap-0.5">
                            <ImageIcon className="size-2.5" aria-hidden />
                            {shot.stills.length}
                          </span>
                        ) : null}
                        {shot.videos.length > 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-warning-foreground">
                            <VideoIcon className="size-2.5" aria-hidden />
                            {shot.videos.length}
                          </span>
                        ) : null}
                        {shot.frameCount > 0 ? (
                          <span className="inline-flex items-center gap-0.5">
                            <FilmIcon className="size-2.5" aria-hidden />
                            {`${shot.frameCount}f`}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </ThreadDetailsCard>
  );
}

function StatusRow({
  label,
  ok,
  detail,
}: {
  readonly label: string;
  readonly ok: boolean;
  readonly detail: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="inline-flex min-w-0 items-center gap-1.5 text-foreground/90">
        {ok ? (
          <CheckCircle2Icon className="size-3.5 shrink-0 text-success-foreground" aria-hidden />
        ) : (
          <AlertTriangleIcon className="size-3.5 shrink-0 text-warning-foreground" aria-hidden />
        )}
        <span className="truncate">{label}</span>
      </span>
      <span
        className={cn(
          "shrink-0 font-mono text-2xs",
          ok ? "text-success-foreground" : "text-warning-foreground",
        )}
      >
        {detail}
      </span>
    </div>
  );
}
