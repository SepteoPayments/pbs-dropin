import type { CSSProperties } from "react";
import type { ThemeName } from "../themes/pbsThemes";
import type { CreateSessionLineItem, CreateSessionResponse } from "./session";
import type { AdyenEnvironment, ConsentMode } from "./enums";

export interface PbsDropinCallbacks {
  onSessionCreated?: (session: CreateSessionResponse) => void;
  onPaymentCompleted?: (result: { resultCode: string }) => void;
  onSessionCancelled?: () => void;
  onError?: (error: Error) => void;
}

/**
 * Public camelCase tokens mapped onto internal `--c-*` CSS variables.
 * The PMS never types those variables; pass this object instead.
 */
export interface PbsDropinThemeOverrides {
  /** Card / form surface → `--c-form-bg`. */
  formBackground?: string;
  /** Light text fields → `--c-ibg`. */
  fieldBackground?: string;
  /** Capture radios, checkboxes — one step darker → `--c-surface2`. */
  controlBackground?: string;
  /** Selected segment → `--c-seg-active`. */
  selectedBackground?: string;
  /** Top accent bar (use `"none"` to hide) → `--c-accent-bar`. */
  accentBar?: string;
  /** Bar height (use `"0px"` to hide) → `--c-accent-bar-h`. */
  accentBarHeight?: string;
  /** Card / control border → `--c-border`. */
  border?: string;
  /** Body text → `--c-text`. */
  text?: string;
  /** Primary button → `--c-btn`. */
  button?: string;
}

export interface PbsDropinProps extends PbsDropinCallbacks {
  /** Bearer used to create the public session. The drop-in never shows this field. */
  accessToken: string;
  /** Public store id sent in the session body. The drop-in never shows this field. */
  publicStoreId: string;
  /** Return URL sent in the session body. The drop-in never shows this field. */
  returnUrl: string;
  /** If provided, the API base URL field is hidden and this value is used. */
  apiBaseUrl?: string;
  /** If provided, the Adyen client-key field is hidden and this value is used. */
  adyenClientKey?: string;
  adyenEnvironment?: AdyenEnvironment;
  /**
   * Languages offered in the compact selector (BCP 47, e.g. fr-FR).
   * One language hides the selector and freezes the drop-in.
   */
  locales?: string[];
  /**
   * Language at launch (form + Adyen `locale`). Defaults to fr-FR when present in `locales`.
   */
  locale?: string;
  /**
   * Currencies offered in the select. Empty / omitted → EUR only.
   */
  currencies?: string[];
  /** Optional Adyen Web `translations` overrides for the Drop-in UI. */
  adyenTranslations?: {
    [locale: string]: {
      [translationKey: string]: string;
    };
  };
  /**
   * Basket lines sent on session create. Adyen only returns Klarna / BNPL when
   * `lineItems` and `shopperCountryCode` are present. A PMS should pass the real
   * basket; the drop-in never shows a Klarna checkbox.
   */
  lineItems?: CreateSessionLineItem[];
  /**
   * Tokenization consent sent on session create (`ASK_FOR_CONSENT` | `FORCED`).
   * When omitted, the test form chooses; `ASK_FOR_CONSENT` shows a checkbox in the Drop-in.
   */
  consentMode?: ConsentMode;
  /** Temporary theme switcher for team review. Defaults to false (Azur only). */
  showThemeSwitcher?: boolean;
  /** Theme applied on first render. Defaults to azur. */
  defaultTheme?: ThemeName;
  /**
   * Extra class on the root (merged with `pbs-dropin`).
   * Host CSS loaded after `pbs-dropin/styles` wins.
   */
  className?: string;
  /**
   * Documented colour tokens mapped to internal CSS variables.
   * Applied after `defaultTheme` vars, before `style`.
   */
  theme?: PbsDropinThemeOverrides;
  /**
   * Escape hatch for extra CSS (including `--c-*` variables).
   * Applied last, after `theme`.
   */
  style?: CSSProperties;
}
