import { T } from "gt-react";

import { cn } from "../../lib/utils";

const FORMATS = [
  { name: "Reel", frame: "9:16", length: "15–60s" },
  { name: "Short", frame: "9:16", length: "35–70s" },
  { name: "Clip", frame: "9:16", length: "4–6s" },
] as const;

const STEPS = ["Frame", "Build", "Still", "Render"] as const;

/**
 * Studio brief for an empty Opera thread. It uses the chat lane width so it
 * lines up with the composer. The row of formats and the filmstrip follow the
 * chapter bar and filmstrip layouts from 21st, drawn with this app's tokens.
 */
export function OperaBenchPanel({ className }: { readonly className?: string }) {
  return (
    <section className={cn("w-full rounded-xl border border-border/70 bg-card px-4 py-3", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            <T>Studio</T>
          </p>
          <h2 className="text-sm font-semibold text-foreground">
            <T>Blender</T>
          </h2>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
          <T>Ask for a reel, a short, or a clip. The agent builds it in Blender.</T>
        </p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {FORMATS.map((format) => (
          <div key={format.name} className="rounded-lg border border-border/70 px-3 py-2">
            <div className="text-sm font-medium text-foreground">{format.name}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              {format.frame} · {format.length}
            </div>
          </div>
        ))}
      </div>

      <ol className="mt-3 grid grid-cols-4 gap-1.5">
        {STEPS.map((step, index) => (
          <li
            key={step}
            className="flex h-16 flex-col justify-end rounded-md bg-muted/70 px-2 pb-1.5"
          >
            <span className="text-[10px] text-muted-foreground">0{index + 1}</span>
            <span className="text-xs font-medium text-foreground">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
