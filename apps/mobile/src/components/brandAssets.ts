import Constants from "expo-constants";

const appVariant = Constants.expoConfig?.extra?.appVariant;

export const T3_CODE_BRAND_MARK_SOURCE =
  appVariant === "development"
    ? require("../../../../assets/dev/opera-dev-ios-1024.png")
    : appVariant === "preview"
      ? require("../../../../assets/nightly/opera-nightly-ios-1024.png")
      : require("../../../../assets/prod/opera-ios-1024.png");
