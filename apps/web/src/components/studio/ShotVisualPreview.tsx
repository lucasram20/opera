/**
 * Crisp monochrome darkroom storyboard thumbnails for each `finn-x-blender-mcp`
 * shot preset. Uses `currentColor` opacity layers so every frame blends cleanly
 * with any dark Opera theme without raw palette colors or continuous repaints.
 */
export function ShotVisualPreview({ recipeId }: { readonly recipeId: string }) {
  switch (recipeId) {
    case "object-forensics":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <circle
            cx="62"
            cy="34"
            r="17"
            fill="currentColor"
            fillOpacity="0.09"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <circle
            cx="62"
            cy="34"
            r="7"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="0.75"
            strokeDasharray="2 2"
          />
          <path
            d="M77 26 L98 16 L136 16"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.65"
            strokeWidth="0.9"
          />
          <circle cx="77" cy="26" r="2" fill="currentColor" fillOpacity="0.9" />
          <rect x="102" y="10" width="32" height="3" rx="1" fill="currentColor" fillOpacity="0.5" />
          <path
            d="M76 42 L98 48 L128 48"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="0.8"
          />
          <rect
            x="102"
            y="42"
            width="24"
            height="2.5"
            rx="1"
            fill="currentColor"
            fillOpacity="0.3"
          />
        </svg>
      );
    case "dossier-desk":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <path d="M120 0 L160 0 L132 64 L54 64 Z" fill="currentColor" fillOpacity="0.06" />
          <rect
            x="34"
            y="14"
            width="66"
            height="40"
            rx="2"
            transform="rotate(-4 67 34)"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
          <rect
            x="44"
            y="20"
            width="22"
            height="16"
            rx="1"
            transform="rotate(-4 55 28)"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path
            d="M72 22 L92 20 M72 27 L90 25 M72 32 L86 31"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <rect
            x="92"
            y="22"
            width="36"
            height="26"
            rx="2"
            transform="rotate(6 110 35)"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="0.8"
          />
        </svg>
      );
    case "ui-widget":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <rect
            x="30"
            y="14"
            width="100"
            height="36"
            rx="6"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <rect
            x="40"
            y="22"
            width="20"
            height="20"
            rx="3"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.5"
            strokeWidth="0.9"
          />
          <path
            d="M44 32 L56 32 M50 26 L50 38"
            stroke="currentColor"
            strokeOpacity="0.6"
            strokeWidth="0.9"
          />
          <rect
            x="68"
            y="24"
            width="44"
            height="3.5"
            rx="1.5"
            fill="currentColor"
            fillOpacity="0.65"
          />
          <rect
            x="68"
            y="32"
            width="30"
            height="2.5"
            rx="1"
            fill="currentColor"
            fillOpacity="0.3"
          />
          <rect
            x="68"
            y="38"
            width="52"
            height="3"
            rx="1.5"
            fill="currentColor"
            fillOpacity="0.18"
          />
        </svg>
      );
    case "maps-charts":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <path d="M18 52 L142 52" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.8" />
          <path
            d="M22 46 Q56 16 86 34 T138 14"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.75"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="22" cy="46" r="2.5" fill="currentColor" fillOpacity="0.7" />
          <circle cx="86" cy="34" r="2.5" fill="currentColor" fillOpacity="0.7" />
          <circle cx="138" cy="14" r="3" fill="currentColor" />
          <rect x="38" y="42" width="7" height="10" rx="1" fill="currentColor" fillOpacity="0.16" />
          <rect x="52" y="36" width="7" height="16" rx="1" fill="currentColor" fillOpacity="0.24" />
          <rect
            x="108"
            y="28"
            width="7"
            height="24"
            rx="1"
            fill="currentColor"
            fillOpacity="0.24"
          />
        </svg>
      );
    case "product-hero":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <ellipse cx="80" cy="52" rx="42" ry="6" fill="currentColor" fillOpacity="0.1" />
          <rect
            x="62"
            y="14"
            width="36"
            height="32"
            rx="6"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeOpacity="0.6"
            strokeWidth="1"
          />
          <path d="M68 14 L68 46" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          <rect
            x="46"
            y="22"
            width="10"
            height="16"
            rx="2"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="0.8"
          />
          <rect
            x="104"
            y="22"
            width="10"
            height="16"
            rx="2"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="0.8"
          />
        </svg>
      );
    case "archive-era":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <rect
            x="42"
            y="10"
            width="76"
            height="44"
            rx="8"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeOpacity="0.5"
            strokeWidth="1"
          />
          <rect
            x="50"
            y="16"
            width="46"
            height="32"
            rx="4"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="0.8"
          />
          <path
            d="M52 24 L94 24 M52 32 L94 32 M52 40 L94 40"
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeWidth="0.8"
          />
          <circle cx="107" cy="24" r="3.5" fill="currentColor" fillOpacity="0.35" />
          <circle cx="107" cy="36" r="3.5" fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case "cards-drift":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <rect
            x="58"
            y="8"
            width="44"
            height="48"
            rx="5"
            transform="rotate(-8 80 32)"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeOpacity="0.65"
            strokeWidth="1"
          />
          <rect
            x="65"
            y="15"
            width="30"
            height="22"
            rx="2"
            transform="rotate(-8 80 26)"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path
            d="M68 44 L92 41"
            transform="rotate(-8 80 42)"
            stroke="currentColor"
            strokeOpacity="0.5"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "worlds-science":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <path
            d="M36 44 L66 20 L98 38 L128 18"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="0.9"
          />
          <path
            d="M36 44 L80 50 L128 18"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="0.8"
          />
          <circle cx="36" cy="44" r="4" fill="currentColor" fillOpacity="0.45" />
          <circle cx="66" cy="20" r="5" fill="currentColor" fillOpacity="0.7" />
          <circle cx="98" cy="38" r="3.5" fill="currentColor" fillOpacity="0.45" />
          <circle cx="128" cy="18" r="4.5" fill="currentColor" fillOpacity="0.75" />
          <circle cx="80" cy="50" r="3" fill="currentColor" fillOpacity="0.35" />
        </svg>
      );
    case "ricks-clips":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <path d="M16 50 L144 50" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
          <rect
            x="26"
            y="18"
            width="22"
            height="32"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="0.8"
          />
          <rect
            x="112"
            y="14"
            width="24"
            height="36"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="0.8"
          />
          <circle cx="80" cy="24" r="9" fill="currentColor" fillOpacity="0.85" />
          <path
            d="M72 50 L75 34 L85 34 L88 50"
            fill="currentColor"
            fillOpacity="0.25"
            stroke="currentColor"
            strokeOpacity="0.6"
            strokeWidth="1"
          />
        </svg>
      );
    case "roblox-story":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <rect
            x="68"
            y="11"
            width="24"
            height="18"
            rx="4"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeOpacity="0.65"
            strokeWidth="1"
          />
          <rect
            x="64"
            y="31"
            width="32"
            height="22"
            rx="2"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeOpacity="0.5"
            strokeWidth="1"
          />
          <rect
            x="52"
            y="32"
            width="9"
            height="19"
            rx="2"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="0.8"
          />
          <rect
            x="99"
            y="32"
            width="9"
            height="19"
            rx="2"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="0.8"
          />
        </svg>
      );
    case "minecraft-3d":
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <path d="M110 0 L150 0 L95 64 L45 64 Z" fill="currentColor" fillOpacity="0.07" />
          <polygon
            points="80,12 106,24 80,36 54,24"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeOpacity="0.6"
            strokeWidth="0.9"
          />
          <polygon
            points="54,24 80,36 80,54 54,42"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
          <polygon
            points="106,24 80,36 80,54 106,42"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 160 64" className="h-full w-full text-foreground" aria-hidden>
          <circle
            cx="80"
            cy="32"
            r="18"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          <ellipse
            cx="80"
            cy="32"
            rx="38"
            ry="10"
            transform="rotate(-14 80 32)"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
          <circle cx="114" cy="24" r="3" fill="currentColor" fillOpacity="0.85" />
        </svg>
      );
  }
}
