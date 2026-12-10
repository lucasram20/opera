import { T, useGT, useMessages } from "gt-react";
import { ArrowUpRightIcon, ClapperboardIcon, FilmIcon, LayersIcon, VideoIcon } from "lucide-react";

import { useComposerDraftStore, type ComposerThreadTarget } from "../../composerDraftStore";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import {
  buildRecipePrompt,
  buildStageActionPrompt,
  formatStudioTimecode,
  getStudioFormat,
  getStudioRecipe,
  getStudioStage,
  resolveStudioResolution,
  STUDIO_FORMATS,
  STUDIO_RECIPES,
  STUDIO_STAGES,
  type StudioAspect,
  type StudioRecipeCategory,
} from "./studioRecipes";
import { useOperaStudioStore } from "./studioStore";
import { useStudioRuntimeData } from "./useStudioData";

const ASPECT_OPTIONS: readonly StudioAspect[] = ["9:16", "16:9"];
const TIMECODE_TICKS = Array.from({ length: 30 }, (_, index) => index);

/**
 * Cinema Darkroom shot launcher for Opera. Maps format, aspect ratio,
 * `finn-x-blender-mcp` shot recipes, and the 6-step Blender pipeline directly
 * into the active composer draft without modifying the composer itself.
 */
export function OperaStudioBench({
  className,
  composerTarget,
  onPromptLoaded,
}: {
  readonly className?: string;
  readonly composerTarget?: ComposerThreadTarget | null;
  readonly onPromptLoaded?: () => void;
}) {
  const gt = useGT();
  const resolveMessage = useMessages();
  const formatId = useOperaStudioStore((state) => state.formatId);
  const aspect = useOperaStudioStore((state) => state.aspect);
  const recipeCategory = useOperaStudioStore((state) => state.recipeCategory);
  const selectedRecipeId = useOperaStudioStore((state) => state.selectedRecipeId);
  const activeStage = useOperaStudioStore((state) => state.activeStage);
  const selectedShotName = useOperaStudioStore((state) => state.selectedShotName);
  const setFormatId = useOperaStudioStore((state) => state.setFormatId);
  const setAspect = useOperaStudioStore((state) => state.setAspect);
  const setRecipeCategory = useOperaStudioStore((state) => state.setRecipeCategory);
  const selectRecipe = useOperaStudioStore((state) => state.selectRecipe);
  const setActiveStage = useOperaStudioStore((state) => state.setActiveStage);

  const { status } = useStudioRuntimeData();

  const format = getStudioFormat(formatId);
  const recipe = getStudioRecipe(selectedRecipeId);
  const stage = getStudioStage(activeStage);
  const resolution = resolveStudioResolution(aspect);
  const visibleRecipes = STUDIO_RECIPES.filter((item) => item.category === recipeCategory);

  const loadPromptIntoComposer = (prompt: string) => {
    if (!composerTarget) return;
    useComposerDraftStore.getState().setPrompt(composerTarget, prompt);
    onPromptLoaded?.();
  };

  const handleSelectRecipe = (recipeId: string) => {
    const picked = getStudioRecipe(recipeId);
    selectRecipe(picked.id);
    if (!composerTarget) return;
    const existing =
      useComposerDraftStore.getState().getComposerDraft(composerTarget)?.prompt ?? "";
    loadPromptIntoComposer(
      buildRecipePrompt({
        recipe: picked,
        format,
        aspect,
        existingPrompt: existing,
      }),
    );
  };

  const handleLoadRecipeBrief = () => {
    if (!composerTarget) return;
    const existing =
      useComposerDraftStore.getState().getComposerDraft(composerTarget)?.prompt ?? "";
    loadPromptIntoComposer(
      buildRecipePrompt({
        recipe,
        format,
        aspect,
        existingPrompt: existing,
      }),
    );
  };

  const handleStageDirective = () => {
    if (!composerTarget) return;
    loadPromptIntoComposer(
      buildStageActionPrompt({
        stage,
        recipe,
        format,
        aspect,
        shotName: selectedShotName,
      }),
    );
  };

  const blenderReady = Boolean(status?.blenderInstalled && status?.blenderMcpInstalled);

  return (
    <section
      aria-label={gt`Opera Blender Studio`}
      className={cn(
        "w-full overflow-hidden rounded-2xl border border-border/65 bg-card/80 shadow-lg/25 backdrop-blur-md",
        className,
      )}
    >
      {/* Top spec bar: heading, live Blender/Cycles telemetry, aspect toggle */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border/50 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <ClapperboardIcon className="size-4 shrink-0 text-warning-foreground" aria-hidden />
          <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">
            <T>Blender Studio Bench</T>
          </h2>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-2xs tabular-nums",
              blenderReady
                ? "border-success/35 bg-success/10 text-success-foreground"
                : "border-warning/35 bg-warning-surface text-warning-foreground",
            )}
          >
            <span
              aria-hidden
              className={cn("size-1.5 rounded-full", blenderReady ? "bg-success" : "bg-warning")}
            />
            {blenderReady ? gt`Blender MCP` : gt`Script / Code`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-2xs text-muted-foreground tabular-nums">
            {gt`${{ resolution: resolution.label }} · ${{ fps: format.fps }} fps · ${{ engine: recipe.engine }}`}
          </span>
          <div
            role="radiogroup"
            aria-label={gt`Aspect ratio`}
            className="inline-flex items-center rounded-md border border-border/60 bg-background/50 p-0.5"
          >
            {ASPECT_OPTIONS.map((option) => {
              const checked = option === aspect;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => setAspect(option)}
                  className={cn(
                    "cursor-pointer rounded-sm px-2 py-0.5 font-mono text-2xs tabular-nums transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    checked
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Format presets strip (flat divided row, no nested cards) */}
      <div
        role="radiogroup"
        aria-label={gt`Shot format`}
        className="grid grid-cols-2 divide-y divide-border/40 border-b border-border/50 sm:grid-cols-5 sm:divide-x sm:divide-y-0"
      >
        {STUDIO_FORMATS.map((item) => {
          const selected = item.id === formatId;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setFormatId(item.id)}
              className={cn(
                "flex cursor-pointer flex-col items-start px-3.5 py-2 text-left transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                selected
                  ? "bg-warning-surface text-foreground"
                  : "text-muted-foreground hover:bg-muted/35 hover:text-foreground",
              )}
            >
              <span className="flex w-full items-center justify-between gap-1 text-xs font-medium text-foreground">
                <span>{item.name}</span>
                <span className="font-mono text-3xs text-muted-foreground tabular-nums">
                  {item.defaultAspect}
                </span>
              </span>
              <span className="mt-0.5 font-mono text-2xs text-muted-foreground tabular-nums">
                {item.lengthLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Recipe category switcher & finn-x-blender-mcp recipe deck */}
      <div className="border-b border-border/50 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label={gt`Recipe library`}
            className="inline-flex items-center gap-1"
          >
            {(
              [
                {
                  id: "blender3d" as StudioRecipeCategory,
                  label: gt`Blender 3D Shots`,
                  Icon: LayersIcon,
                },
                {
                  id: "storyCoded" as StudioRecipeCategory,
                  label: gt`Story & Coded`,
                  Icon: VideoIcon,
                },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = recipeCategory === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRecipeCategory(id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    active
                      ? "border-warning/45 bg-warning-surface text-foreground"
                      : "border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" aria-hidden />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {composerTarget ? (
            <Button type="button" size="compact" variant="outline" onClick={handleLoadRecipeBrief}>
              <ArrowUpRightIcon className="size-3.5" aria-hidden />
              <T>Load recipe in prompt</T>
            </Button>
          ) : null}
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleRecipes.map((item) => {
            const selected = item.id === recipe.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => handleSelectRecipe(item.id)}
                className={cn(
                  "flex cursor-pointer flex-col items-start rounded-lg border px-2.5 py-2 text-left transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  selected
                    ? "border-warning/60 bg-warning-surface"
                    : "border-border/50 bg-background/35 hover:border-border hover:bg-muted/35",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-foreground">{item.name}</span>
                  <span className="shrink-0 font-mono text-3xs text-warning-foreground tabular-nums">
                    {item.sectionRef}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-2xs leading-snug text-muted-foreground">
                  {resolveMessage(item.summary)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6-step finn-x-blender-mcp pipeline rail + SMPTE timecode strip */}
      <div className="px-4 py-2.5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-2xs text-muted-foreground tabular-nums">
            <FilmIcon className="size-3.5 text-warning-foreground" aria-hidden />
            <span>{formatStudioTimecode(stage.timecodeSeconds, format.fps)}</span>
            <span aria-hidden className="text-border">
              /
            </span>
            <span className="font-sans text-xs text-foreground/90">
              {resolveMessage(stage.shortHint)}
            </span>
          </div>
          {composerTarget ? (
            <Button type="button" size="xs" variant="ghost" onClick={handleStageDirective}>
              <span>{resolveMessage(stage.actionLabel)}</span>
              <ArrowUpRightIcon className="size-3" aria-hidden />
            </Button>
          ) : null}
        </div>

        <ol className="grid grid-cols-3 gap-1 sm:grid-cols-6">
          {STUDIO_STAGES.map((step) => {
            const selected = step.index === activeStage;
            const completed = step.index < activeStage;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveStage(step.index)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between rounded-md border px-2 py-1.5 text-left transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    selected
                      ? "border-warning/65 bg-warning-surface text-foreground"
                      : completed
                        ? "border-border/55 bg-muted/45 text-foreground/85"
                        : "border-border/40 bg-background/30 text-muted-foreground hover:bg-muted/35 hover:text-foreground",
                  )}
                >
                  <span className="truncate text-2xs font-medium">
                    {resolveMessage(step.label)}
                  </span>
                  <span className="font-mono text-3xs text-muted-foreground tabular-nums">
                    {step.index + 1}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div aria-hidden="true" className="mt-1.5 flex h-1.5 items-end justify-between px-0.5">
          {TIMECODE_TICKS.map((tick) => (
            <span
              key={tick}
              className={cn(
                "w-px",
                tick % 5 === 0 ? "h-1.5 bg-muted-foreground/50" : "h-1 bg-border/70",
              )}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
