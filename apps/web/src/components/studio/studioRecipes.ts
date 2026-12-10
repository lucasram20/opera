import { msg, type Msg } from "gt-react";

import { m } from "../../i18n/messages";

export type StudioFormatId = "widget" | "clip" | "reel" | "short";
export type StudioAspect = "9:16" | "16:9";
export type StudioRecipeCategory = "blender3d" | "storyCoded";
export type StudioCameraMoveId =
  | "push-in"
  | "orbit-30"
  | "parallax-drift"
  | "top-down"
  | "rack-focus"
  | "static-lock";
export type StudioLightingMoodId =
  | "key-rim-haze"
  | "practical-warm"
  | "noir-contrast"
  | "neon-night";

export interface StudioFormatPreset {
  readonly id: StudioFormatId;
  readonly name: string;
  readonly shortDuration: string;
  readonly defaultAspect: StudioAspect;
  readonly lengthLabel: string;
  readonly defaultSeconds: number;
  readonly fps: number;
  readonly engine: string;
}

export interface StudioCameraMove {
  readonly id: StudioCameraMoveId;
  readonly label: string | Msg;
  readonly promptDirective: string;
}

export interface StudioLightingMood {
  readonly id: StudioLightingMoodId;
  readonly label: string | Msg;
  readonly promptDirective: string;
}

export interface StudioRecipe {
  readonly id: string;
  readonly category: StudioRecipeCategory;
  readonly name: string;
  readonly sectionRef: string;
  readonly summary: string | Msg;
  readonly engine: string;
  readonly defaultFormatId: StudioFormatId;
  readonly promptSeed: string;
}

export interface StudioPipelineStage {
  readonly index: number;
  readonly id: "tools" | "reference" | "brief" | "build" | "still" | "render";
  readonly label: string | Msg;
  readonly shortHint: string | Msg;
  readonly actionLabel: string | Msg;
  readonly timecodeSeconds: number;
}

export const STUDIO_FORMATS: readonly StudioFormatPreset[] = [
  {
    id: "widget",
    name: "Widget",
    shortDuration: "3s",
    defaultAspect: "16:9",
    lengthLabel: "3s",
    defaultSeconds: 3,
    fps: 30,
    engine: "Cycles",
  },
  {
    id: "clip",
    name: "Clip",
    shortDuration: "5s",
    defaultAspect: "9:16",
    lengthLabel: "4–6s",
    defaultSeconds: 5,
    fps: 30,
    engine: "Cycles",
  },
  {
    id: "reel",
    name: "Reel",
    shortDuration: "15s",
    defaultAspect: "9:16",
    lengthLabel: "15–60s",
    defaultSeconds: 15,
    fps: 30,
    engine: "Cycles",
  },
  {
    id: "short",
    name: "Short",
    shortDuration: "45s",
    defaultAspect: "9:16",
    lengthLabel: "35–70s",
    defaultSeconds: 45,
    fps: 30,
    engine: "Cycles",
  },
] as const;

export const STUDIO_CAMERA_MOVES: readonly StudioCameraMove[] = [
  {
    id: "push-in",
    label: msg("Slow Push-In"),
    promptDirective: "slow eased camera push-in along local axis with subtle parallax",
  },
  {
    id: "orbit-30",
    label: msg("30° Orbit"),
    promptDirective:
      "smooth 30-degree arc orbit around the hero subject with labels square to camera",
  },
  {
    id: "parallax-drift",
    label: msg("Parallax Drift"),
    promptDirective:
      "gentle lateral parallax drift across layered foreground and background planes",
  },
  {
    id: "top-down",
    label: msg("Top-Down Slide"),
    promptDirective:
      "elevated top-down framing pushing toward the focal detail with clean page slides",
  },
  {
    id: "rack-focus",
    label: msg("Macro Focus"),
    promptDirective:
      "shallow depth of field racking focus smoothly from foreground detail to hero subject",
  },
  {
    id: "static-lock",
    label: msg("Micro Drift"),
    promptDirective:
      "near-locked cinema tripod with subtle breathing drift so the frame feels filmed",
  },
] as const;

export const STUDIO_LIGHTING_MOODS: readonly StudioLightingMood[] = [
  {
    id: "key-rim-haze",
    label: msg("Key + Rim + Haze"),
    promptDirective:
      "directional key light, crisp rim separation, dim fill, and thin volumetric haze",
  },
  {
    id: "practical-warm",
    label: msg("Practical Warm"),
    promptDirective:
      "warm raking practical lamp catching surface textures with cool ambient shadow fill",
  },
  {
    id: "noir-contrast",
    label: msg("Noir Contrast"),
    promptDirective:
      "high-contrast darkroom chiaroscuro with soft bloom on specular highlights and low grain",
  },
  {
    id: "neon-night",
    label: msg("Neon Night"),
    promptDirective:
      "moody night grade with crisp emissive accents, subtle volumetric fog glow, and gentle vignette",
  },
] as const;

export const STUDIO_RECIPES: readonly StudioRecipe[] = [
  {
    id: "object-forensics",
    category: "blender3d",
    name: "Object Forensics",
    sectionRef: "G08",
    summary: msg("Hero object with thin callout lines, x-ray shell, or globe highlight"),
    engine: "Cycles 4K",
    defaultFormatId: "clip",
    promptSeed:
      "Build a moody hero-object forensics shot with thin white leader callouts, subtle haze, and shallow depth of field.",
  },
  {
    id: "dossier-desk",
    category: "blender3d",
    name: "Dossier Desk",
    sectionRef: "G03",
    summary: msg("Desk spread, page slide reveal, floating displays, or title card"),
    engine: "Cycles 4K",
    defaultFormatId: "clip",
    promptSeed:
      "Build a top-down dossier and evidence desk reveal with textured paper fibres, practical desk lamp raking light, and a sliding page reveal.",
  },
  {
    id: "ui-widget",
    category: "blender3d",
    name: "3s UI Widget",
    sectionRef: "G07",
    summary: msg("3-second tactile HUD scan, map ping, code entry, or lock card"),
    engine: "Cycles 4K",
    defaultFormatId: "widget",
    promptSeed:
      "Build a 3-second 3D interface widget with overshoot pop-in, layered depth planes for parallax, clean medium sans typography, and soft glare bloom.",
  },
  {
    id: "maps-charts",
    category: "blender3d",
    name: "Maps & Data",
    sectionRef: "G05",
    summary: msg("Traced map routes, 3D bar/line graphs, timelines, or comparisons"),
    engine: "Cycles 4K",
    defaultFormatId: "clip",
    promptSeed:
      "Build a filmed 3D map/data explainer shot with glowing traced route or animated chart risers, lit backdrop, and steady camera push-in.",
  },
  {
    id: "product-hero",
    category: "blender3d",
    name: "Product Hero",
    sectionRef: "G06",
    summary: msg("Product hero, exploded view, logo reveal, moving type, or phone screen"),
    engine: "Cycles 4K",
    defaultFormatId: "clip",
    promptSeed:
      "Build a studio product hero / exploded-view shot with key-rim-fill lighting, worn material detail, and staggered element reveal.",
  },
  {
    id: "archive-era",
    category: "blender3d",
    name: "Archive & CRT",
    sectionRef: "G02",
    summary: msg("Photo parallax depth, newspaper drop, retro CRT TV, or war-room table"),
    engine: "Cycles 4K",
    defaultFormatId: "clip",
    promptSeed:
      "Build an archival history shot (photo parallax, printed headline, or retro CRT playback) with drifting dust, subtle flicker, and warm grade.",
  },
  {
    id: "cards-drift",
    category: "blender3d",
    name: "Cards & Drift",
    sectionRef: "G04",
    summary: msg("Spinning collectible card, drifting silhouette, or tracking callout"),
    engine: "Cycles 4K",
    defaultFormatId: "clip",
    promptSeed:
      "Build a dramatic two-sided collectible card or drifting figure reveal with thin rim emission, atmospheric haze, and camera parallax.",
  },
  {
    id: "worlds-science",
    category: "blender3d",
    name: "Worlds & City",
    sectionRef: "G09",
    summary: msg("Night city, glowing node network, DNA, dominoes, or miniature room"),
    engine: "Cycles 4K",
    defaultFormatId: "clip",
    promptSeed:
      "Build a miniature world or glowing network shot with volumetric haze, controlled practical lights, and slow parallax drift.",
  },
  {
    id: "ricks-clips",
    category: "storyCoded",
    name: "Ricks Clips 2.5D",
    sectionRef: "S+W05",
    summary: msg("2D white-head character in 3D world with Remotion studio & camera grammar"),
    engine: "Blender / Remotion",
    defaultFormatId: "short",
    promptSeed:
      "Build a Ricks Clips 2.5D/3D animated story short following the Ricks Clips studio camera grammar, character library, and beat timeline.",
  },
  {
    id: "roblox-story",
    category: "storyCoded",
    name: "Roblox 3D Story",
    sectionRef: "W08",
    summary: msg("3D Roblox Blender story short or 2D What-If viral episode"),
    engine: "Blender / Code",
    defaultFormatId: "short",
    promptSeed:
      "Build a Roblox 3D Blender animated story short with expressive staging, punchy beat timing, and clean Cycles lighting.",
  },
  {
    id: "minecraft-3d",
    category: "storyCoded",
    name: "Minecraft 3D",
    sectionRef: "W04",
    summary: msg("Block-world Blender cinematic short with volumetric atmosphere"),
    engine: "Blender Cycles",
    defaultFormatId: "short",
    promptSeed:
      "Build a Minecraft 3D Blender story short with crisp voxel materials, atmospheric sun beams, and dynamic camera framing.",
  },
  {
    id: "coded-explainer",
    category: "storyCoded",
    name: "Kurzgesagt / Code",
    sectionRef: "W02",
    summary: msg("Full-code Kurzgesagt, Infographics Show, Stickman, or Map Explainer"),
    engine: "Remotion / Three.js",
    defaultFormatId: "reel",
    promptSeed:
      "Build a viral full-code animated explainer (Kurzgesagt / Infographics / Stickman / Map Explainer) with paced visual beats and clean motion curves.",
  },
] as const;

export const STUDIO_STAGES: readonly StudioPipelineStage[] = [
  {
    index: 0,
    id: "tools",
    label: msg("Tools"),
    shortHint: msg("Verify Blender MCP and available image or render tools silently"),
    actionLabel: msg("Check tools"),
    timecodeSeconds: 0,
  },
  {
    index: 1,
    id: "reference",
    label: msg("Frame"),
    shortHint: msg("Agree on one hero frame look before building geometry"),
    actionLabel: msg("Plan frame"),
    timecodeSeconds: 1,
  },
  {
    index: 2,
    id: "brief",
    label: msg("Brief"),
    shortHint: msg("Lock Shot, Design, Animation, Lighting, Finish and Output paths"),
    actionLabel: msg("Write brief"),
    timecodeSeconds: 2,
  },
  {
    index: 3,
    id: "build",
    label: msg("Build"),
    shortHint: msg("Assemble assets, materials, lighting, camera move and keyframes in Blender"),
    actionLabel: msg("Build scene"),
    timecodeSeconds: 3,
  },
  {
    index: 4,
    id: "still",
    label: msg("Still"),
    shortHint: msg("Render one 4K test still at the hero beat and verify before full render"),
    actionLabel: msg("Render still"),
    timecodeSeconds: 4,
  },
  {
    index: 5,
    id: "render",
    label: msg("Render"),
    shortHint: msg("Time 1 frame, background-render PNG sequence, encode 4K 30fps MP4"),
    actionLabel: msg("Render MP4"),
    timecodeSeconds: 5,
  },
] as const;

export function getStudioFormat(id: StudioFormatId): StudioFormatPreset {
  return STUDIO_FORMATS.find((item) => item.id === id) ?? STUDIO_FORMATS[1]!;
}

export function getStudioRecipe(id: string): StudioRecipe {
  return STUDIO_RECIPES.find((item) => item.id === id) ?? STUDIO_RECIPES[0]!;
}

export function getStudioStage(index: number): StudioPipelineStage {
  return STUDIO_STAGES[index] ?? STUDIO_STAGES[0]!;
}

export function getStudioCameraMove(id: StudioCameraMoveId): StudioCameraMove {
  return STUDIO_CAMERA_MOVES.find((item) => item.id === id) ?? STUDIO_CAMERA_MOVES[0]!;
}

export function getStudioLightingMood(id: StudioLightingMoodId): StudioLightingMood {
  return STUDIO_LIGHTING_MOODS.find((item) => item.id === id) ?? STUDIO_LIGHTING_MOODS[0]!;
}

export function resolveStudioResolution(aspect: StudioAspect): {
  readonly width: number;
  readonly height: number;
  readonly label: string;
} {
  return aspect === "9:16"
    ? { width: 2160, height: 3840, label: "2160×3840" }
    : { width: 3840, height: 2160, label: "3840×2160" };
}

export function formatStudioTimecode(seconds: number, fps = 30): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;
  const frames = Math.floor((Math.max(0, seconds) - safeSeconds) * fps);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}:${pad(frames)}`;
}

export function buildRecipePrompt(input: {
  readonly recipe: StudioRecipe;
  readonly format: StudioFormatPreset;
  readonly aspect: StudioAspect;
  readonly cameraMove?: StudioCameraMove;
  readonly lightingMood?: StudioLightingMood;
  readonly existingPrompt?: string;
}): string {
  const res = resolveStudioResolution(input.aspect);
  const frames = input.format.defaultSeconds * input.format.fps;
  const header = `/finn-x-blender-mcp [${input.recipe.name} · § ${input.recipe.sectionRef}]`;
  const spec = `Format: ${input.format.name} (${input.aspect}, ${res.label}, ${input.format.fps} fps, ~${input.format.defaultSeconds}s / ${frames} frames, ${input.recipe.engine})`;
  const opticsLines: string[] = [];
  if (input.cameraMove) {
    opticsLines.push(`Camera: ${input.cameraMove.promptDirective}`);
  }
  if (input.lightingMood) {
    opticsLines.push(`Lighting: ${input.lightingMood.promptDirective}`);
  }
  const existing = (input.existingPrompt ?? "").trim();

  if (existing.length > 0 && !existing.startsWith("/finn-x-blender-mcp")) {
    return [header, spec, ...opticsLines, "", existing].join("\n");
  }
  return [
    header,
    spec,
    ...opticsLines,
    input.recipe.promptSeed,
    "",
    m(
      msg(
        "Start at Step 1–2 (check connected tools and propose the hero reference frame + shot brief before building).",
      ),
    ),
  ].join("\n");
}

export function buildStageActionPrompt(input: {
  readonly stage: StudioPipelineStage;
  readonly recipe: StudioRecipe;
  readonly format: StudioFormatPreset;
  readonly aspect: StudioAspect;
  readonly shotName?: string | null;
}): string {
  const res = resolveStudioResolution(input.aspect);
  const shotContext = input.shotName ? ` for shot "${input.shotName}"` : "";
  switch (input.stage.id) {
    case "tools":
      return `/finn-x-blender-mcp ${m(msg("Check connected Blender MCP and image tools, confirm Blender version via bpy.app.version_string, and report which route we will use"))} (${input.recipe.name}, ${input.aspect} ${res.label}).`;
    case "reference":
      return `/finn-x-blender-mcp ${m(msg("Step 2 (Reference Frame)"))}${shotContext}: § ${input.recipe.sectionRef} (${input.recipe.name}) ${input.aspect} (${res.label}), ${m(msg("propose or generate one hero reference frame for approval before touching Blender."))}.`;
    case "brief":
      return `/finn-x-blender-mcp ${m(msg("Step 3 (Shot Brief)"))}${shotContext}: § ${input.recipe.sectionRef} · ${input.format.name} (${input.aspect}, ${res.label}, ${input.format.fps} fps), ${m(msg("write the full Shot Brief (Shot, Design, Animation, Lighting, Finish, Assets, Output)."))}.`;
    case "build":
      return `/finn-x-blender-mcp ${m(msg("Step 4 (Build in Blender)"))}${shotContext}: ${m(msg("read § G01 and build the approved brief in Blender via MCP (assets, materials, lighting, camera move, timeline keyframes, finish) and save the .blend in Downloads."))}.`;
    case "still":
      return `/finn-x-blender-mcp ${m(msg("Step 5 (4K Test Still)"))}${shotContext}: ${res.label}, ${m(msg("render one Cycles test still at the hero beat into stills/, verify framing/labels/lighting against the brief, and show it for approval."))}.`;
    case "render":
      return `/finn-x-blender-mcp ${m(msg("Step 6 (Render & Deliver)"))}${shotContext}: ${m(msg("time one frame at final settings (under 3 hours), start the background Blender PNG sequence render, verify the first frames, encode the 30 fps H.264 MP4, and report exact output paths."))}.`;
  }
}
