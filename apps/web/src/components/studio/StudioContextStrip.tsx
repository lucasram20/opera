import { T, useGT } from "gt-react";
import { ClapperboardIcon, Code2Icon, FolderOpenIcon, MonitorPlayIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { getStudioFormat, resolveStudioResolution } from "./studioRecipes";
import { useOperaStudioStore } from "./studioStore";
import { useStudioRuntimeData } from "./useStudioData";

function shortFolderName(path: string | null, fallback: string): string {
  if (!path) return fallback;
  const normalized = path.replace(/[\\/]+$/, "");
  const parts = normalized.split(/[\\/]/);
  return parts[parts.length - 1] || normalized;
}

/**
 * Compact below-composer studio bar shown in Studio Mode in place of Romulus's
 * git branch/checkout toolbar. Keeps the composer permissions slot and offers
 * a one-click toggle into Dev Mode whenever git/worktree controls are needed.
 */
export function StudioContextStrip({
  onOpenStageMonitor,
  trailing,
}: {
  readonly onOpenStageMonitor?: () => void;
  readonly trailing?: ReactNode;
}) {
  const gt = useGT();
  const formatId = useOperaStudioStore((state) => state.formatId);
  const aspect = useOperaStudioStore((state) => state.aspect);
  const toggleWorkspaceMode = useOperaStudioStore((state) => state.toggleWorkspaceMode);
  const { status, shots, outputRoot } = useStudioRuntimeData();

  const format = getStudioFormat(formatId);
  const resolution = resolveStudioResolution(aspect);
  const blenderReady = Boolean(status?.blenderInstalled && status?.blenderMcpInstalled);
  const skillReady = Boolean(status?.skillPublished);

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
          <ClapperboardIcon className="size-3.5 text-warning-foreground" aria-hidden />
          <span>{blenderReady ? gt`Blender MCP` : gt`Blender offline`}</span>
        </SharedTooltipTrigger>

        <span aria-hidden className="text-border">
          ·
        </span>

        <span className="font-mono text-2xs tabular-nums">
          {`${format.name} ${aspect} (${resolution.label})`}
        </span>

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

        {skillReady ? (
          <span className="hidden font-mono text-3xs text-success-foreground md:inline">
            finn-x-blender-mcp
          </span>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {onOpenStageMonitor ? (
          <Button type="button" size="micro" variant="ghost-muted" onClick={onOpenStageMonitor}>
            <MonitorPlayIcon className="size-3" aria-hidden />
            <span>{shots.length > 0 ? `${gt`Stage`} (${shots.length})` : gt`Stage`}</span>
          </Button>
        ) : null}

        <SharedTooltipTrigger
          render={
            <Button
              type="button"
              size="micro"
              variant="ghost-muted"
              onClick={toggleWorkspaceMode}
            />
          }
          label={gt`Switch to Dev Mode for Git branches, worktrees, diffs, and editor tools`}
        >
          <Code2Icon className="size-3" aria-hidden />
          <T>Dev mode</T>
        </SharedTooltipTrigger>

        {trailing}
      </div>
    </div>
  );
}
