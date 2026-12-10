import type { ScopedThreadRef } from "@t3tools/contracts";
import { T, useGT, useMessages } from "gt-react";
import {
  CameraIcon,
  CheckCircle2Icon,
  AlertTriangleIcon,
  FilmIcon,
  FolderOpenIcon,
  ImageIcon,
  MonitorPlayIcon,
  RefreshCwIcon,
  SunMediumIcon,
  VideoIcon,
} from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../../lib/utils";
import { ThreadDetailsCard } from "../chat/ThreadDetailsCard";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { OperaLogo } from "./OperaLogo";
import { STUDIO_CAMERA_MOVES, STUDIO_LIGHTING_MOODS } from "./studioRecipes";
import { useOperaStudioStore } from "./studioStore";
import { useStudioRuntimeData } from "./useStudioData";

/**
 * Higgsfield-inspired Director's Deck floating card on the right side of Opera:
 * live Blender/MCP/Skill readiness, interactive Camera Movement & Lighting Mood
 * selectors, and quick access to rendered shots in the Stage Monitor.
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
  const resolveMessage = useMessages();
  const cameraMoveId = useOperaStudioStore((state) => state.cameraMoveId);
  const lightingMoodId = useOperaStudioStore((state) => state.lightingMoodId);
  const setCameraMoveId = useOperaStudioStore((state) => state.setCameraMoveId);
  const setLightingMoodId = useOperaStudioStore((state) => state.setLightingMoodId);
  const setSelectedShotName = useOperaStudioStore((state) => state.setSelectedShotName);

  const { status, shots, outputRoot, loading, bridgeAvailable, refresh } = useStudioRuntimeData();
  const recentShots = shots.slice(0, 5);

  const handleOpenShot = (shotName: string) => {
    setSelectedShotName(shotName);
    onOpenStageMonitor(shotName);
  };

  return (
    <ThreadDetailsCard
      threadRef={threadRef}
      anchor={anchor}
      handle={handle}
      contentKey={`director:${cameraMoveId}:${lightingMoodId}:${recentShots.length}:${status?.skillPublished ? "1" : "0"}`}
    >
      {() => (
        <div className="w-64 divide-y divide-border/45 text-xs">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <OperaLogo className="size-4" />
              <span className="truncate font-semibold text-foreground">
                <T>Director Deck</T>
              </span>
            </div>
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
          </div>

          {/* Compact Engine Readiness Badges */}
          <div className="grid grid-cols-3 gap-1 px-3 py-2">
            <ReadinessPill
              label={gt`Blender`}
              ok={Boolean(status?.blenderInstalled)}
              pending={!bridgeAvailable}
            />
            <ReadinessPill
              label={gt`MCP`}
              ok={Boolean(status?.blenderMcpInstalled)}
              pending={!bridgeAvailable}
            />
            <ReadinessPill label={gt`Skill`} ok={status?.skillPublished ?? true} pending={false} />
          </div>

          {/* Camera Movement Controls */}
          <div className="px-3 py-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 font-medium text-foreground">
              <CameraIcon className="size-3.5 text-muted-foreground" aria-hidden />
              <T>Camera Move</T>
            </div>
            <div className="grid grid-cols-2 gap-1" role="radiogroup" aria-label={gt`Camera Move`}>
              {STUDIO_CAMERA_MOVES.map((move) => {
                const selected = move.id === cameraMoveId;
                return (
                  <button
                    key={move.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setCameraMoveId(move.id)}
                    className={cn(
                      "cursor-pointer truncate rounded-md border px-2 py-1 text-left text-2xs font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                      selected
                        ? "border-foreground/70 bg-foreground text-background"
                        : "border-border/45 bg-background/40 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {resolveMessage(move.label)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lighting & Grade Controls */}
          <div className="px-3 py-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 font-medium text-foreground">
              <SunMediumIcon className="size-3.5 text-muted-foreground" aria-hidden />
              <T>Lighting Mood</T>
            </div>
            <div
              className="grid grid-cols-2 gap-1"
              role="radiogroup"
              aria-label={gt`Lighting Mood`}
            >
              {STUDIO_LIGHTING_MOODS.map((mood) => {
                const selected = mood.id === lightingMoodId;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setLightingMoodId(mood.id)}
                    className={cn(
                      "cursor-pointer truncate rounded-md border px-2 py-1 text-left text-2xs font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                      selected
                        ? "border-foreground/70 bg-foreground text-background"
                        : "border-border/45 bg-background/40 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {resolveMessage(mood.label)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Renders & Stage Monitor */}
          <div className="px-3 py-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-medium text-foreground">
                <T>Renders</T>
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
              <p className="py-0.5 text-2xs leading-relaxed text-muted-foreground">
                <T>4K stills and MP4 renders saved to Downloads appear here.</T>
              </p>
            ) : (
              <ul className="space-y-1">
                {recentShots.map((shot) => (
                  <li key={shot.name}>
                    <button
                      type="button"
                      onClick={() => handleOpenShot(shot.name)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-muted/50 outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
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
                          <span className="inline-flex items-center gap-0.5 text-foreground">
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

            {outputRoot ? (
              <SharedTooltipTrigger
                render={
                  <div className="mt-2 flex items-center gap-1.5 border-t border-border/35 pt-2 text-3xs text-muted-foreground" />
                }
                label={outputRoot}
              >
                <FolderOpenIcon className="size-3 shrink-0" aria-hidden />
                <span className="truncate font-mono">{outputRoot}</span>
              </SharedTooltipTrigger>
            ) : null}
          </div>
        </div>
      )}
    </ThreadDetailsCard>
  );
}

function ReadinessPill({
  label,
  ok,
  pending,
}: {
  readonly label: string;
  readonly ok: boolean;
  readonly pending: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center gap-1 rounded-md border px-1.5 py-1 text-3xs font-medium",
        pending
          ? "border-border/45 bg-background/30 text-muted-foreground"
          : ok
            ? "border-success/30 bg-success/10 text-success-foreground"
            : "border-warning/30 bg-warning-surface text-warning-foreground",
      )}
    >
      {ok ? (
        <CheckCircle2Icon className="size-3 shrink-0" aria-hidden />
      ) : (
        <AlertTriangleIcon className="size-3 shrink-0" aria-hidden />
      )}
      <span className="truncate">{label}</span>
    </span>
  );
}
