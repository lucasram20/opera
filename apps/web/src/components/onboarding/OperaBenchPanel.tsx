import { T, useGT } from "gt-react";
import { useState } from "react";

import { cn } from "../../lib/utils";

const FORMATS = [
  { name: "Reel", frame: "9:16", length: "15–60s" },
  { name: "Short", frame: "9:16", length: "35–70s" },
  { name: "Clip", frame: "9:16", length: "4–6s" },
] as const;

const STEPS = ["Frame", "Build", "Still", "Render"] as const;

/**
 * Studio brief for an empty Opera thread. Format chips and a four-frame
 * filmstrip sit in the chat lane, drawn with this app's tokens.
 */
export function OperaBenchPanel({ className }: { readonly className?: string }) {
  const gt = useGT();
  const [formatIndex, setFormatIndex] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const format = FORMATS[formatIndex] ?? FORMATS[0];
  const frame = STEPS[frameIndex] ?? STEPS[0];

  return (
    <section
      aria-label={gt`Studio`}
      className={cn("w-full rounded-xl border border-border/70 bg-card px-4 py-3", className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-2xs font-medium tracking-wide text-muted-foreground uppercase">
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

      <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label={gt`Format`}>
        {FORMATS.map((item, index) => {
          const selected = index === formatIndex;
          return (
            <button
              key={item.name}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setFormatIndex(index)}
              className={cn(
                "rounded-lg border px-3 py-2 text-left outline-hidden ring-ring focus-visible:ring-2 focus-visible:ring-inset",
                selected ? "border-primary/60 bg-muted/50" : "border-border/70 hover:bg-muted/40",
              )}
            >
              <div className="text-sm font-medium text-foreground">{item.name}</div>
              <div className="mt-0.5 text-2xs text-muted-foreground">
                {item.frame} · {item.length}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between font-mono text-3xs text-muted-foreground">
          <span>00:00:0{frameIndex}:00</span>
          <span>
            {frame} · {format.frame}
          </span>
        </div>
        <ol className="grid grid-cols-4 gap-1.5">
          {STEPS.map((step, index) => {
            const selected = index === frameIndex;
            return (
              <li key={step}>
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-label={gt`Frame ${{ index: index + 1 }} of ${{ count: STEPS.length }}, ${{ name: step }}`}
                  onClick={() => setFrameIndex(index)}
                  className={cn(
                    "flex h-16 w-full flex-col justify-end rounded-md border bg-muted/70 px-2 pb-1.5 text-left outline-hidden ring-ring focus-visible:ring-2 focus-visible:ring-inset",
                    selected ? "border-primary/70" : "border-transparent",
                  )}
                >
                  <span className="text-3xs text-muted-foreground">0{index + 1}</span>
                  <span className="text-xs font-medium text-foreground">{step}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div aria-hidden="true" className="mt-1.5 flex h-1.5 items-end justify-between">
          {Array.from({ length: 24 }, (_, index) => (
            <span key={index} className="h-1.5 w-px bg-border" />
          ))}
        </div>
      </div>
    </section>
  );
}
