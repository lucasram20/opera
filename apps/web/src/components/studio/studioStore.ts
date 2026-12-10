import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "../../lib/storage";
import {
  getStudioFormat,
  getStudioRecipe,
  type StudioAspect,
  type StudioCameraMoveId,
  type StudioFormatId,
  type StudioLightingMoodId,
  type StudioRecipeCategory,
} from "./studioRecipes";

export const OPERA_STUDIO_STORAGE_KEY = "opera:studio:v2";

interface OperaStudioState {
  formatId: StudioFormatId;
  aspect: StudioAspect;
  recipeCategory: StudioRecipeCategory;
  selectedRecipeId: string;
  cameraMoveId: StudioCameraMoveId;
  lightingMoodId: StudioLightingMoodId;
  activeStage: number;
  selectedShotName: string | null;
  setFormatId: (formatId: StudioFormatId) => void;
  setAspect: (aspect: StudioAspect) => void;
  setRecipeCategory: (category: StudioRecipeCategory) => void;
  selectRecipe: (recipeId: string) => void;
  setCameraMoveId: (cameraMoveId: StudioCameraMoveId) => void;
  setLightingMoodId: (lightingMoodId: StudioLightingMoodId) => void;
  setActiveStage: (stage: number) => void;
  setSelectedShotName: (shotName: string | null) => void;
}

export const useOperaStudioStore = create<OperaStudioState>()(
  persist(
    (set) => ({
      formatId: "clip",
      aspect: "9:16",
      recipeCategory: "blender3d",
      selectedRecipeId: "object-forensics",
      cameraMoveId: "push-in",
      lightingMoodId: "key-rim-haze",
      activeStage: 0,
      selectedShotName: null,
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
      setCameraMoveId: (cameraMoveId) => set({ cameraMoveId }),
      setLightingMoodId: (lightingMoodId) => set({ lightingMoodId }),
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
