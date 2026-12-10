import { cn } from "../../lib/utils";

/** Opera cat brand mark rendered from the shipped public asset. */
export function OperaLogo({
  className,
  alt = "",
}: {
  readonly className?: string;
  readonly alt?: string;
}) {
  return (
    <img
      src="/opera-logo.png"
      alt={alt}
      aria-hidden={alt === "" ? true : undefined}
      decoding="async"
      draggable={false}
      className={cn("size-5 shrink-0 rounded-sm object-contain select-none", className)}
    />
  );
}
