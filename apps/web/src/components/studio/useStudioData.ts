import { useEffect } from "react";
import { create } from "zustand";

import {
  fetchStudioShots,
  fetchStudioStatus,
  type StudioShotSummary,
  type StudioStatusResponse,
} from "./studioApi";

interface StudioRuntimeState {
  status: StudioStatusResponse | null;
  shots: readonly StudioShotSummary[];
  outputRoot: string | null;
  loading: boolean;
  loadedOnce: boolean;
  bridgeAvailable: boolean;
}

export const useStudioRuntimeStore = create<StudioRuntimeState>(() => ({
  status: null,
  shots: [],
  outputRoot: null,
  loading: false,
  loadedOnce: false,
  bridgeAvailable: false,
}));

let inflightRefresh: Promise<void> | null = null;

export function refreshStudioRuntime(): Promise<void> {
  if (inflightRefresh) return inflightRefresh;
  useStudioRuntimeStore.setState({ loading: true });

  inflightRefresh = Promise.all([fetchStudioStatus(), fetchStudioShots(30)])
    .then(([status, shotsResponse]) => {
      const bridgeAvailable = status !== null || shotsResponse !== null;
      useStudioRuntimeStore.setState({
        status,
        shots: shotsResponse?.shots ?? [],
        outputRoot: shotsResponse?.outputRoot ?? status?.outputRoot ?? null,
        loading: false,
        loadedOnce: true,
        bridgeAvailable,
      });
    })
    .finally(() => {
      inflightRefresh = null;
    });

  return inflightRefresh;
}

export function useStudioRuntimeData() {
  const state = useStudioRuntimeStore();

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- loads initial Blender status and shot folder listings from the studio HTTP bridge on mount
  useEffect(() => {
    if (!useStudioRuntimeStore.getState().loadedOnce) {
      void refreshStudioRuntime();
    }
  }, []);

  return {
    status: state.status,
    shots: state.shots,
    outputRoot: state.outputRoot,
    loading: state.loading,
    loadedOnce: state.loadedOnce,
    bridgeAvailable: state.bridgeAvailable,
    refresh: refreshStudioRuntime,
  };
}
