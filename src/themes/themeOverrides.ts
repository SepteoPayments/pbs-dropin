import type { CSSProperties } from "react";
import type { PbsDropinThemeOverrides } from "../types/props";

const THEME_OVERRIDE_TO_CSS_VAR: Record<
  keyof PbsDropinThemeOverrides,
  string
> = {
  formBackground: "--c-form-bg",
  fieldBackground: "--c-ibg",
  controlBackground: "--c-surface2",
  selectedBackground: "--c-seg-active",
  accentBar: "--c-accent-bar",
  accentBarHeight: "--c-accent-bar-h",
  border: "--c-border",
  text: "--c-text",
  button: "--c-btn",
};

export function themeOverridesToCssVars(
  theme?: PbsDropinThemeOverrides,
): CSSProperties {
  if (!theme) {
    return {};
  }

  const vars: Record<string, string> = {};
  for (const key of Object.keys(THEME_OVERRIDE_TO_CSS_VAR) as Array<
    keyof PbsDropinThemeOverrides
  >) {
    const value = theme[key];
    if (value !== undefined) {
      vars[THEME_OVERRIDE_TO_CSS_VAR[key]] = value;
    }
  }
  return vars as CSSProperties;
}
