import { describe, expect, it } from "vitest";
import { themeOverridesToCssVars } from "../../src/themes/themeOverrides";

describe("themeOverridesToCssVars", () => {
  it("returns an empty object when theme is omitted", () => {
    expect(themeOverridesToCssVars()).toEqual({});
  });

  it("maps documented camelCase tokens to internal CSS variables", () => {
    expect(
      themeOverridesToCssVars({
        formBackground: "#f8fafc",
        fieldBackground: "#ffffff",
        controlBackground: "#e2e8f0",
        selectedBackground: "#cbd5e1",
        accentBar: "none",
        accentBarHeight: "0px",
        border: "#e2e8f0",
        text: "#0f172a",
        button: "#4f46e5",
      }),
    ).toEqual({
      "--c-form-bg": "#f8fafc",
      "--c-ibg": "#ffffff",
      "--c-surface2": "#e2e8f0",
      "--c-seg-active": "#cbd5e1",
      "--c-accent-bar": "none",
      "--c-accent-bar-h": "0px",
      "--c-border": "#e2e8f0",
      "--c-text": "#0f172a",
      "--c-btn": "#4f46e5",
    });
  });

  it("omits keys that are not provided", () => {
    expect(themeOverridesToCssVars({ formBackground: "#abc" })).toEqual({
      "--c-form-bg": "#abc",
    });
  });
});
