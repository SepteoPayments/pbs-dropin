import type { CSSProperties } from 'react'
import type { PbsAppearanceVariables } from '../types/appearance'

// propriété CSS du paquet alimentée par chaque jeton commun
const PACKAGE_PROPERTIES: Record<keyof PbsAppearanceVariables, string> = {
	colorPrimary: '--pbs-color-primary',
	colorOnPrimary: '--pbs-color-on-primary',
	colorBackground: '--pbs-color-background',
	colorText: '--pbs-color-text',
	colorTextSecondary: '--pbs-color-text-secondary',
	colorDanger: '--pbs-color-danger',
	colorSuccess: '--pbs-color-success',
	colorBorder: '--pbs-color-border',
	fontFamily: '--pbs-font-family',
	fontSizeBase: '--pbs-font-size',
	borderRadius: '--pbs-radius',
}

/**
 * @param variables jetons communs passés par l'intégrateur
 * @return les propriétés CSS du paquet à poser sur sa racine
 */
// Traduit les jetons communs en propriétés CSS des éléments du paquet.
export function packageStyle(variables: PbsAppearanceVariables | undefined): CSSProperties | undefined {
	const entries = Object.entries(variables ?? {})
		.filter(([token, value]) => token in PACKAGE_PROPERTIES && typeof value === 'string' && value.length > 0)
		.map(([token, value]) => [PACKAGE_PROPERTIES[token as keyof PbsAppearanceVariables], value])
	return entries.length > 0 ? (Object.fromEntries(entries) as CSSProperties) : undefined
}

/**
 * @param widget conteneur du formulaire du PSP
 * @param variables jetons communs passés par l'intégrateur
 */
// Marque le conteneur avec les jetons fournis, pour n'activer que leurs règles CSS.
export function markProvidedTokens(widget: HTMLElement, variables: PbsAppearanceVariables | undefined): void {
	const tokens = Object.entries(variables ?? {})
		.filter(([, value]) => typeof value === 'string' && value.length > 0)
		.map(([token]) => token)
	if (tokens.length > 0) {
		widget.dataset.pbsTokens = tokens.join(' ')
	}
}
