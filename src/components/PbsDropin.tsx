import { useState, type CSSProperties } from "react";
import { usePbsDropinFlow } from "../hooks/usePbsDropinFlow";
import { getPbsMessages } from "../i18n/messages";
import {
  DEFAULT_PBS_THEME,
  PBS_THEMES,
  type ThemeName,
} from "../themes/pbsThemes";
import { themeOverridesToCssVars } from "../themes/themeOverrides";
import type { PbsDropinProps } from "../types";
import { isProvidedProp } from "../utils/hybridValue";
import { AdyenDropinMount } from "./AdyenDropinMount";
import { SessionForm } from "./SessionForm";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function PbsDropin(props: PbsDropinProps) {
  const flow = usePbsDropinFlow(props);
  const messages = getPbsMessages(flow.locale);
  const showThemeSwitcher = props.showThemeSwitcher ?? false;
  const [theme, setTheme] = useState<ThemeName>(
    props.defaultTheme ?? DEFAULT_PBS_THEME,
  );
  const themeVars = PBS_THEMES[theme].vars as CSSProperties;
  const className = ["pbs-dropin", props.className].filter(Boolean).join(" ");
  const style: CSSProperties = {
    ...themeVars,
    ...themeOverridesToCssVars(props.theme),
    ...props.style,
  };

  return (
    <div
      className={className}
      data-testid="pbs-dropin"
      data-theme={theme}
      style={style}
    >
      {showThemeSwitcher && (
        <ThemeSwitcher
          theme={theme}
          label={messages.themeSwitcher}
          onChange={setTheme}
        />
      )}
      <div className="pbs-dropin__section" data-testid="pbs-dropin-card">
        <SessionForm
          form={flow.form}
          errors={flow.errors}
          messages={messages}
          availableLocales={flow.availableLocales}
          showLanguageSelector={flow.showLanguageSelector}
          currencyOptions={flow.currencyOptions}
          apiBaseUrlPropProvided={isProvidedProp(props.apiBaseUrl)}
          adyenClientKeyPropProvided={isProvidedProp(props.adyenClientKey)}
          showConsentMode={props.consentMode === undefined}
          disabled={flow.status === "submitting" || flow.session !== null}
          canSubmit={flow.canSubmit}
          isSubmitting={flow.status === "submitting"}
          onFieldChange={flow.updateField}
          onSubmit={() => {
            void flow.submit();
          }}
          onResetSession={flow.session ? flow.resetSession : undefined}
        />

        {flow.submitError && (
          <div
            className="pbs-dropin__banner pbs-dropin__banner--error"
            role="alert"
          >
            {flow.submitError}
          </div>
        )}

        {flow.session && flow.form.provider === "adyen" && (
          <AdyenDropinMount
            session={flow.session}
            clientKey={flow.resolvedAdyenClientKey}
            environment={flow.adyenEnvironment}
            locale={flow.locale}
            countryCode={flow.form.shopperCountryCode}
            translations={props.adyenTranslations}
            messages={messages}
            onPaymentCompleted={props.onPaymentCompleted}
            onError={props.onError}
          />
        )}
      </div>
    </div>
  );
}
