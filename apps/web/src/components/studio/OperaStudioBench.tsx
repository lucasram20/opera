import { T, useGT, useMessages } from "gt-react";
import {
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FilmIcon,
  LayersIcon,
  VideoIcon,
} from "lucide-react";
import { useState } from "react";

import { useComposerDraftStore, type ComposerThreadTarget } from "../../composerDraftStore";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { ShotVisualPreview } from "./ShotVisualPreview";
import {
  buildRecipePrompt,
  buildStageActionPrompt,
  getStudioCameraMove,
  getStudioFormat,
  getStudioLightingMood,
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
const PAGE_SIZE = 4;

/**
 * Compact Higgsfield-inspired Cinema Studio deck that sits cleanly above the
 * composer without clipping. Pairs visual shot-style cards with aspect,
 * duration, and 6-step `finn-x-blender-mcp` pipeline controls.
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
  const cameraMoveId = useOperaStudioStore((state) => state.cameraMoveId);
  const lightingMoodId = useOperaStudioStore((state) => state.lightingMoodId);
  const activeStage = useOperaStudioStore((state) => state.activeStage);
  const selectedShotName = useOperaStudioStore((state) => state.selectedShotName);
  const setFormatId = useOperaStudioStore((state) => state.setFormatId);
  const setAspect = useOperaStudioStore((state) => state.setAspect);
  const setRecipeCategory = useOperaStudioStore((state) => state.setRecipeCategory);
  const selectRecipe = useOperaStudioStore((state) => state.selectRecipe);
  const setActiveStage = useOperaStudioStore((state) => state.setActiveStage);

  const [page, setPage] = useState(0);
  const { status } = useStudioRuntimeData();

  const format = getStudioFormat(formatId);
  const recipe = getStudioRecipe(selectedRecipeId);
  const stage = getStudioStage(activeStage);
  const cameraMove = getStudioCameraMove(cameraMoveId);
  const lightingMood = getStudioLightingMood(lightingMoodId);
  const resolution = resolveStudioResolution(aspect);

  const categoryRecipes = STUDIO_RECIPES.filter((item) => item.category === recipeCategory);
  const totalPages = Math.max(1, Math.ceil(categoryRecipes.length / PAGE_SIZE));
  const clampedPage = Math.min(page, totalPages - 1);
  const visibleRecipes = categoryRecipes.slice(
    clampedPage * PAGE_SIZE,
    clampedPage * PAGE_SIZE + PAGE_SIZE,
  );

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
        cameraMove,
        lightingMood,
        existingPrompt: existing,
      }),
    );
  };

  const handleStageDirective = (stageIndex: number) => {
    setActiveStage(stageIndex);
    if (!composerTarget) return;
    loadPromptIntoComposer(
      buildStageActionPrompt({
        stage: getStudioStage(stageIndex),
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
      aria-label={gt`Opera Cinema Studio`}
      className={cn(
        "w-full overflow-hidden rounded-2xl border border-border/60 bg-card/75 shadow-lg/30 backdrop-blur-md",
        className,
      )}
    >
      {/* Top Cinema Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/45 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Category segmented pill */}
          <div
            role="tablist"
            aria-label={gt`Shot library`}
            className="inline-flex items-center rounded-lg border border-border/55 bg-background/55 p-0.5"
          >
            {(
              [
                {
                  id: "blender3d" as StudioRecipeCategory,
                  label: gt`Blender 3D`,
                  Icon: LayersIcon,
                },
                {
                  id: "storyCoded" as StudioRecipeCategory,
                  label: gt`Story & Code`,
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
                  onClick={() => {
                    setRecipeCategory(id);
                    setPage(0);
                  }}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    active
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3 shrink-0" aria-hidden />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Aspect ratio segmented pill */}
          <div
            role="radiogroup"
            aria-label={gt`Aspect ratio`}
            className="inline-flex items-center rounded-lg border border-border/55 bg-background/55 p-0.5"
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
                    "cursor-pointer rounded-md px-2 py-1 font-mono text-2xs tabular-nums transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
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

          {/* Duration pills */}
          <div
            role="radiogroup"
            aria-label={gt`Duration`}
            className="hidden items-center rounded-lg border border-border/55 bg-background/55 p-0.5 sm:inline-flex"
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
                    "cursor-pointer rounded-md px-2 py-1 font-mono text-2xs tabular-nums transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    selected
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.shortDuration}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 font-mono text-2xs text-muted-foreground tabular-nums md:inline-flex">
            <span
              aria-hidden
              className={cn("size-1.5 rounded-full", blenderReady ? "bg-success" : "bg-warning")}
            />
            {gt`${{ resolution: resolution.label }} · ${{ fps: format.fps }}fps`}
          </span>

          {totalPages > 1 ? (
            <div className="inline-flex items-center gap-0.5">
              <Button
                type="button"
                size="icon-xs"
                variant="ghost-muted"
                aria-label={gt`Previous shot presets`}
                disabled={clampedPage === 0}
                onClick={() => setPage((value) => Math.max(0, value - 1))}
              >
                <ChevronLeftIcon className="size-3.5" aria-hidden />
              </Button>
              <span className="px-1 font-mono text-3xs text-muted-foreground tabular-nums">
                {`${clampedPage + 1}/${totalPages}`}
              </span>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost-muted"
                aria-label={gt`Next shot presets`}
                disabled={clampedPage >= totalPages - 1}
                onClick={() => setPage((value) => Math.min(totalPages - 1, value + 1))}
              >
                <ChevronRightIcon className="size-3.5" aria-hidden />
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Higgsfield-Style Visual Shot Style Filmstrip */}
      <div className="grid grid-cols-2 gap-2 px-3 py-2.5 sm:grid-cols-4">
        {visibleRecipes.map((item) => {
          const selected = item.id === recipe.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              onClick={() => handleSelectRecipe(item.id)}
              className={cn(
                "group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                selected
                  ? "border-foreground/75 bg-muted/45"
                  : "border-border/50 bg-background/45 hover:border-border hover:bg-muted/25",
              )}
            >
              <div className="relative h-14 w-full overflow-hidden border-b border-border/35 bg-background/70">
                <ShotVisualPreview recipeId={item.id} />
                <span className="absolute top-1.5 right-1.5 rounded-sm bg-background/80 px-1 py-0.5 font-mono text-3xs text-muted-foreground tabular-nums">
                  {item.sectionRef}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5">
                <span className="truncate text-xs font-medium text-foreground">{item.name}</span>
                <ArrowUpRightIcon
                  className={cn(
                    "size-3 shrink-0 transition-opacity",
                    selected
                      ? "text-foreground opacity-100"
                      : "text-muted-foreground opacity-0 group-hover:opacity-80",
                  )}
                  aria-hidden
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Compact 6-Step Pipeline Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/45 bg-background/30 px-3 py-1.5">
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label={gt`Pipeline stages`}
        >
          <FilmIcon className="mr-1 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          {STUDIO_STAGES.map((step) => {
            const selected = step.index === activeStage;
            return (
              <button
                key={step.id}
                type="button"
                aria-pressed={selected}
                onClick={() => handleStageDirective(step.index)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-2xs font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  selected
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                <span className="font-mono text-3xs opacity-70 tabular-nums">{step.index + 1}</span>
                <span>{resolveMessage(step.label)}</span>
              </button>
            );
          })}
        </div>

        {composerTarget ? (
          <Button
            type="button"
            size="micro"
            variant="ghost-muted"
            onClick={() => handleStageDirective(stage.index)}
          >
            <span>{resolveMessage(stage.actionLabel)}</span>
            <ArrowUpRightIcon className="size-3" aria-hidden />
          </Button>
        ) : (
          <span className="font-mono text-3xs text-muted-foreground">
            <T>finn-x-blender-mcp</T>
          </span>
        )}
      </div>
    </section>
  );
}
