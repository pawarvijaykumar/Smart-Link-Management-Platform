import AppearanceContext, {
  AppearanceProvider,
  useAppearance,
  useTheme,
  DEFAULT_APPEARANCE,
  LIGHT_PRESETS,
  DARK_PRESETS,
  ACCENT_PRESETS,
  normalizeAppearance,
  resolveEffectiveTheme,
  resolveEffectivePreset,
  applyAppearanceToDom,
  getUserAppearanceKey,
  PUBLIC_MODE_KEY,
} from "./AppearanceContext";

export {
  AppearanceProvider as ThemeProvider,
  AppearanceProvider,
  useAppearance,
  useTheme,
  DEFAULT_APPEARANCE,
  LIGHT_PRESETS,
  DARK_PRESETS,
  ACCENT_PRESETS,
  normalizeAppearance,
  resolveEffectiveTheme,
  resolveEffectivePreset,
  applyAppearanceToDom,
  getUserAppearanceKey,
  PUBLIC_MODE_KEY,
};

export default AppearanceContext;
