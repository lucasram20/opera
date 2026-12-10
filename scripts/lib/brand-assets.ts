export const BRAND_ASSET_PATHS = {
  developmentIconComposerProject: "assets/dev/opera-dev-ios-1024.png",
  developmentIosIconPng: "assets/dev/opera-dev-ios-1024.png",
  developmentUniversalIconPng: "assets/dev/opera-dev-universal-1024.png",

  productionIconComposerProject: "assets/prod/opera-ios-1024.png",
  productionIosIconPng: "assets/prod/opera-ios-1024.png",
  productionMacIconPng: "assets/prod/opera-macos-1024.png",
  productionLinuxIconPng: "assets/prod/opera-universal-1024.png",
  productionWindowsIconIco: "assets/prod/opera-windows.ico",
  productionWebFaviconIco: "assets/prod/opera-web-favicon.ico",
  productionWebFavicon16Png: "assets/prod/opera-web-favicon-16x16.png",
  productionWebFavicon32Png: "assets/prod/opera-web-favicon-32x32.png",
  productionWebAppleTouchIconPng: "assets/prod/opera-web-apple-touch-180.png",
  productionWebIcon192Png: "assets/prod/opera-web-icon-192x192.png",
  productionWebIcon512Png: "assets/prod/opera-web-icon-512x512.png",

  nightlyIconComposerProject: "assets/nightly/opera-nightly-ios-1024.png",
  nightlyIosIconPng: "assets/nightly/opera-nightly-ios-1024.png",
  nightlyMacIconPng: "assets/nightly/opera-nightly-macos-1024.png",
  nightlyLinuxIconPng: "assets/nightly/opera-nightly-universal-1024.png",
  nightlyWindowsIconIco: "assets/nightly/opera-nightly-windows.ico",
  nightlyWebFaviconIco: "assets/nightly/opera-nightly-web-favicon.ico",
  nightlyWebFavicon16Png: "assets/nightly/opera-nightly-web-favicon-16x16.png",
  nightlyWebFavicon32Png: "assets/nightly/opera-nightly-web-favicon-32x32.png",
  nightlyWebAppleTouchIconPng: "assets/nightly/opera-nightly-web-apple-touch-180.png",
  nightlyWebIcon192Png: "assets/nightly/opera-nightly-web-icon-192x192.png",
  nightlyWebIcon512Png: "assets/nightly/opera-nightly-web-icon-512x512.png",

  developmentDesktopIconPng: "assets/dev/opera-dev-macos-1024.png",
  developmentWindowsIconIco: "assets/dev/opera-dev-windows.ico",
  developmentWebFaviconIco: "assets/dev/opera-dev-web-favicon.ico",
  developmentWebFavicon16Png: "assets/dev/opera-dev-web-favicon-16x16.png",
  developmentWebFavicon32Png: "assets/dev/opera-dev-web-favicon-32x32.png",
  developmentWebAppleTouchIconPng: "assets/dev/opera-dev-web-apple-touch-180.png",
  developmentWebIcon192Png: "assets/dev/opera-dev-web-icon-192x192.png",
  developmentWebIcon512Png: "assets/dev/opera-dev-web-icon-512x512.png",
} as const;

export type WebAssetBrand = "development" | "nightly" | "production";

export const WEB_ASSET_CHANNELS = ["latest", "nightly"] as const;

export type WebAssetChannel = (typeof WEB_ASSET_CHANNELS)[number];

export function resolveWebAssetBrandForChannel(channel: WebAssetChannel): WebAssetBrand {
  return channel === "nightly" ? "nightly" : "production";
}

export interface IconOverride {
  readonly sourceRelativePath: string;
  readonly targetRelativePath: string;
}

const WEB_ICON_TARGET_FILENAMES = {
  faviconIco: "favicon.ico",
  favicon16Png: "favicon-16x16.png",
  favicon32Png: "favicon-32x32.png",
  appleTouchIconPng: "apple-touch-icon.png",
  icon192Png: "icon-192x192.png",
  icon512Png: "icon-512x512.png",
} as const;

const WEB_ICON_SOURCE_PATHS_BY_BRAND = {
  development: {
    faviconIco: BRAND_ASSET_PATHS.developmentWebFaviconIco,
    favicon16Png: BRAND_ASSET_PATHS.developmentWebFavicon16Png,
    favicon32Png: BRAND_ASSET_PATHS.developmentWebFavicon32Png,
    appleTouchIconPng: BRAND_ASSET_PATHS.developmentWebAppleTouchIconPng,
    icon192Png: BRAND_ASSET_PATHS.developmentWebIcon192Png,
    icon512Png: BRAND_ASSET_PATHS.developmentWebIcon512Png,
  },
  nightly: {
    faviconIco: BRAND_ASSET_PATHS.nightlyWebFaviconIco,
    favicon16Png: BRAND_ASSET_PATHS.nightlyWebFavicon16Png,
    favicon32Png: BRAND_ASSET_PATHS.nightlyWebFavicon32Png,
    appleTouchIconPng: BRAND_ASSET_PATHS.nightlyWebAppleTouchIconPng,
    icon192Png: BRAND_ASSET_PATHS.nightlyWebIcon192Png,
    icon512Png: BRAND_ASSET_PATHS.nightlyWebIcon512Png,
  },
  production: {
    faviconIco: BRAND_ASSET_PATHS.productionWebFaviconIco,
    favicon16Png: BRAND_ASSET_PATHS.productionWebFavicon16Png,
    favicon32Png: BRAND_ASSET_PATHS.productionWebFavicon32Png,
    appleTouchIconPng: BRAND_ASSET_PATHS.productionWebAppleTouchIconPng,
    icon192Png: BRAND_ASSET_PATHS.productionWebIcon192Png,
    icon512Png: BRAND_ASSET_PATHS.productionWebIcon512Png,
  },
} as const satisfies Record<WebAssetBrand, Record<keyof typeof WEB_ICON_TARGET_FILENAMES, string>>;

export function resolveWebIconOverrides(
  brand: WebAssetBrand,
  targetDirectory: string,
): ReadonlyArray<IconOverride> {
  const sourcePaths = WEB_ICON_SOURCE_PATHS_BY_BRAND[brand];
  return [
    {
      sourceRelativePath: sourcePaths.faviconIco,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.faviconIco}`,
    },
    {
      sourceRelativePath: sourcePaths.favicon16Png,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.favicon16Png}`,
    },
    {
      sourceRelativePath: sourcePaths.favicon32Png,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.favicon32Png}`,
    },
    {
      sourceRelativePath: sourcePaths.appleTouchIconPng,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.appleTouchIconPng}`,
    },
    {
      sourceRelativePath: sourcePaths.icon192Png,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.icon192Png}`,
    },
    {
      sourceRelativePath: sourcePaths.icon512Png,
      targetRelativePath: `${targetDirectory}/${WEB_ICON_TARGET_FILENAMES.icon512Png}`,
    },
  ];
}

export const DEVELOPMENT_ICON_OVERRIDES = resolveWebIconOverrides("development", "dist/client");

export const DEVELOPMENT_PUBLIC_ICON_OVERRIDES = resolveWebIconOverrides(
  "development",
  "apps/web/public",
);
