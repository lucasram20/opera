import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "../../lib/storage";
import {
  getStudioFormat,
  getStudioRecipe,
  type StudioAspect,
  type StudioFormatId,
  type StudioRecipeCategory,
} from "./studioRecipes";

export type OperaWorkspaceMode = "studio" | "dev";

export const OPERA_STUDIO_STORAGE_KEY = "opera:studio:v1";

interface OperaStudioState {
  workspaceMode: OperaWorkspaceMode;
  formatId: StudioFormatId;
  aspect: StudioAspect;
  recipeCategory: StudioRecipeCategory;
  selectedRecipeId: string;
  activeStage: number;
  selectedShotName: string | null;
  setWorkspaceMode: (mode: OperaWorkspaceMode) => void;
  toggleWorkspaceMode: () => void;
  setFormatId: (formatId: StudioFormatId) => void;
  setAspect: (aspect: StudioAspect) => void;
  setRecipeCategory: (category: StudioRecipeCategory) => void;
  selectRecipe: (recipeId: string) => void;
  setActiveStage: (stage: number) => void;
  setSelectedShotName: (shotName: string | null) => void;
}

export const useOperaStudioStore = create<OperaStudioState>()(
  persist(
    (set) => ({
      workspaceMode: "studio",
      formatId: "reel",
      aspect: "9:16",
      recipeCategory: "blender3d",
      selectedRecipeId: "object-forensics",
      activeStage: 0,
      selectedShotName: null,
      setWorkspaceMode: (workspaceMode) => set({ workspaceMode }),
      toggleWorkspaceMode: () =>
        set((state) => ({
          workspaceMode: state.workspaceMode === "studio" ? "dev" : "studio",
        })),
      setFormatId: (formatId) => {
        const format = getStudioFormat(formatId);
        set({ formatId, aspect: format.defaultAspect });
      },
      setAspect: (aspect) => set({ aspect }),
      setRecipeCategory: (recipeCategory) => set({ recipeCategory }),
      selectRecipe: (recipeId) => {
        const recipe = getStudioRecipe(recipeId);
        set({
          selectedRecipeId: recipe.id,
          recipeCategory: recipe.category,
        });
      },
      setActiveStage: (activeStage) =>
        set({ activeStage: Math.max(0, Math.min(5, Math.floor(activeStage))) }),
      setSelectedShotName: (selectedShotName) => set({ selectedShotName }),
    }),
    {
      name: OPERA_STUDIO_STORAGE_KEY,
      storage: createJSONStorage(() =>
        resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined),
      ),
    },
  ),
);
