import { useGT, useMessages } from "gt-react";
import { ClapperboardIcon, FolderOpenIcon, MonitorPlayIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { getStudioCameraMove, getStudioFormat, resolveStudioResolution } from "./studioRecipes";
import { useOperaStudioStore } from "./studioStore";
import { useStudioRuntimeData } from "./useStudioData";

function shortFolderName(path: string | null, fallback: string): string {
  if (!path) return fallback;
  const normalized = path.replace(/[\\/]+$/, "");
  const parts = normalized.split(/[\\/]/);
  return parts[parts.length - 1] || normalized;
}

/**
 * Minimal below-composer cinema bar for Opera showing live Blender MCP status,
 * active frame/camera spec, output folder, Stage Monitor trigger, and permissions.
 */
export function StudioContextStrip({
  onOpenStageMonitor,
  trailing,
}: {
  readonly onOpenStageMonitor?: () => void;
  readonly trailing?: ReactNode;
}) {
  const gt = useGT();
  const resolveMessage = useMessages();
  const formatId = useOperaStudioStore((state) => state.formatId);
  const aspect = useOperaStudioStore((state) => state.aspect);
  const cameraMoveId = useOperaStudioStore((state) => state.cameraMoveId);
  const { status, shots, outputRoot } = useStudioRuntimeData();

  const format = getStudioFormat(formatId);
  const cameraMove = getStudioCameraMove(cameraMoveId);
  const resolution = resolveStudioResolution(aspect);
  const blenderReady = Boolean(status?.blenderInstalled && status?.blenderMcpInstalled);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-1.5 text-xs text-muted-foreground">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
        <SharedTooltipTrigger
          render={<span className="inline-flex items-center gap-1.5 text-foreground/90" />}
          label={
            blenderReady
              ? (status?.blenderPath ?? gt`Blender MCP ready`)
              : gt`Blender MCP not detected; script and coded workflows remain available`
          }
        >
          <span
            aria-hidden
            className={cn("size-1.5 rounded-full", blenderReady ? "bg-success" : "bg-warning")}
          />
          <ClapperboardIcon className="size-3.5 text-foreground/80" aria-hidden />
          <span>{blenderReady ? gt`Blender MCP` : gt`Blender offline`}</span>
        </SharedTooltipTrigger>

        <span aria-hidden className="text-border">
          ·
        </span>

        <span className="font-mono text-2xs tabular-nums">
          {`${aspect} · ${resolution.label} · ${format.shortDuration}`}
        </span>

        <span aria-hidden className="hidden text-border md:inline">
          ·
        </span>

        <span className="hidden text-2xs md:inline">{resolveMessage(cameraMove.label)}</span>

        <span aria-hidden className="hidden text-border sm:inline">
          ·
        </span>

        <SharedTooltipTrigger
          render={<span className="hidden items-center gap-1 text-2xs sm:inline-flex" />}
          label={outputRoot ?? gt`Default shot output folder`}
        >
          <FolderOpenIcon className="size-3 shrink-0" aria-hidden />
          <span className="max-w-28 truncate">{shortFolderName(outputRoot, gt`Downloads`)}</span>
        </SharedTooltipTrigger>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {onOpenStageMonitor ? (
          <Button type="button" size="micro" variant="ghost-muted" onClick={onOpenStageMonitor}>
            <MonitorPlayIcon className="size-3" aria-hidden />
            <span>{shots.length > 0 ? `${gt`Stage`} (${shots.length})` : gt`Stage`}</span>
          </Button>
        ) : null}

        {trailing}
      </div>
    </div>
  );
}
