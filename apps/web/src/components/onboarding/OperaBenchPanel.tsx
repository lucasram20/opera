import type { ComposerThreadTarget } from "../../composerDraftStore";
import { OperaStudioBench } from "../studio/OperaStudioBench";

/**
 * Studio bench for an empty Opera thread. Delegates to the interactive
 * Cinema Darkroom `OperaStudioBench` wired to `finn-x-blender-mcp`.
 */
export function OperaBenchPanel({
  className,
  composerTarget,
  onPromptLoaded,
}: {
  readonly className?: string;
  readonly composerTarget?: ComposerThreadTarget | null;
  readonly onPromptLoaded?: () => void;
}) {
  return (
    <OperaStudioBench
      {...(className !== undefined ? { className } : {})}
      {...(composerTarget !== undefined ? { composerTarget } : {})}
      {...(onPromptLoaded !== undefined ? { onPromptLoaded } : {})}
    />
  );
}
