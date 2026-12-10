import { describe, expect, it } from "vite-plus/test";

import {
  buildRecipePrompt,
  buildStageActionPrompt,
  formatStudioTimecode,
  getStudioFormat,
  getStudioRecipe,
  getStudioStage,
  resolveStudioResolution,
  STUDIO_RECIPES,
  STUDIO_STAGES,
} from "./studioRecipes";

describe("studioRecipes", () => {
  it("resolves 9:16 vertical and 16:9 widescreen 4K resolutions", () => {
    expect(resolveStudioResolution("9:16")).toEqual({
      width: 2160,
      height: 3840,
      label: "2160×3840",
    });
    expect(resolveStudioResolution("16:9")).toEqual({
      width: 3840,
      height: 2160,
      label: "3840×2160",
    });
  });

  it("formats studio SMPTE timecode cleanly", () => {
    expect(formatStudioTimecode(0)).toBe("00:00:00:00");
    expect(formatStudioTimecode(5)).toBe("00:00:05:00");
    expect(formatStudioTimecode(75.5, 30)).toBe("00:01:15:15");
  });

  it("covers both Blender 3D and Story/Coded finn-x-blender-mcp recipes", () => {
    const blender3d = STUDIO_RECIPES.filter((r) => r.category === "blender3d");
    const storyCoded = STUDIO_RECIPES.filter((r) => r.category === "storyCoded");
    expect(blender3d.length).toBeGreaterThanOrEqual(8);
    expect(storyCoded.length).toBeGreaterThanOrEqual(4);
    expect(STUDIO_STAGES).toHaveLength(6);
  });

  it("builds a structured /finn-x-blender-mcp prompt without erasing user text", () => {
    const recipe = getStudioRecipe("object-forensics");
    const format = getStudioFormat("clip");
    const merged = buildRecipePrompt({
      recipe,
      format,
      aspect: "9:16",
      existingPrompt: "Vintage brass pocket watch floating in warm mist",
    });
    expect(merged).toContain("/finn-x-blender-mcp [Object Forensics · § G08]");
    expect(merged).toContain("2160×3840");
    expect(merged).toContain("Vintage brass pocket watch floating in warm mist");
  });

  it("replaces an existing generated studio header cleanly when switching recipes", () => {
    const first = buildRecipePrompt({
      recipe: getStudioRecipe("ui-widget"),
      format: getStudioFormat("widget"),
      aspect: "16:9",
    });
    const second = buildRecipePrompt({
      recipe: getStudioRecipe("ricks-clips"),
      format: getStudioFormat("short"),
      aspect: "9:16",
      existingPrompt: first,
    });
    expect(second).toContain("/finn-x-blender-mcp [Ricks Clips 2.5D/3D · § S + § W05]");
    expect(second).not.toContain("3s UI Widget");
  });

  it("builds actionable stage prompts for all 6 pipeline steps", () => {
    const recipe = getStudioRecipe("dossier-desk");
    const format = getStudioFormat("reel");
    for (let i = 0; i < STUDIO_STAGES.length; i += 1) {
      const prompt = buildStageActionPrompt({
        stage: getStudioStage(i),
        recipe,
        format,
        aspect: "9:16",
        shotName: "harbour-courier",
      });
      expect(prompt.startsWith("/finn-x-blender-mcp")).toBe(true);
    }
  });
});
