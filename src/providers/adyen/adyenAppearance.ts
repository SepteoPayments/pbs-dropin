import type { CardConfiguration } from '@adyen/adyen-web'
import type { PbsAppearance, PbsAppearanceVariables } from '../../types/appearance'

type CardStyles = NonNullable<CardConfiguration['styles']>

// variables Adyen alimentées par chaque jeton commun
const ADYEN_VARIABLES: Record<Exclude<keyof PbsAppearanceVariables, 'fontFamily' | 'colorSuccess'>, string[]> = {
	colorPrimary: [
		'--adyen-sdk-color-background-inverse-primary',
		'--adyen-sdk-color-background-inverse-primary-hover',
		'--adyen-sdk-color-background-always-dark',
		'--adyen-sdk-color-background-always-dark-active',
		'--adyen-sdk-color-outline-primary-active',
		'--adyen-sdk-focus-ring-color',
		'--adyen-sdk-color-label-highlight',
	],
	colorOnPrimary: ['--adyen-sdk-color-label-on-color'],
	colorBackground: ['--adyen-sdk-color-background-primary'],
	colorText: ['--adyen-sdk-color-label-primary'],
	colorTextSecondary: ['--adyen-sdk-color-label-secondary', '--adyen-sdk-color-label-tertiary'],
	colorDanger: ['--adyen-sdk-color-label-critical', '--adyen-sdk-color-outline-critical'],
	colorBorder: ['--adyen-sdk-color-outline-primary', '--adyen-sdk-color-outline-secondary', '--adyen-sdk-color-separator-primary'],
	fontSizeBase: ['--adyen-sdk-text-body-font-size'],
	borderRadius: ['--adyen-sdk-border-radius-s', '--adyen-sdk-border-radius-m', '--adyen-sdk-border-radius-l'],
}

/**
 * @param appearance personnalisation passée par l'intégrateur
 * @return les propriétés CSS à poser sur le conteneur du Drop-in
 */
// Traduit les jetons communs et les variables natives en propriétés CSS Adyen.
export function adyenCssProperties(appearance: PbsAppearance | undefined): Record<string, string> {
	const variables = appearance?.variables ?? {}
	const properties: Record<string, string> = {}
	for (const [token, names] of Object.entries(ADYEN_VARIABLES)) {
		const value = variables[token as keyof PbsAppearanceVariables]
		if (value) {
			names.forEach(name => (properties[name] = value))
		}
	}
	if (variables.fontFamily) {
		properties['font-family'] = variables.fontFamily
	}
	return { ...properties, ...appearance?.adyen?.cssVariables }
}

/**
 * @param appearance personnalisation passée par l'intégrateur
 * @return le style des champs carte sécurisés, ou undefined sans personnalisation
 */
// Construit le style des champs carte, affichés dans des iframes Adyen.
export function adyenCardStyles(appearance: PbsAppearance | undefined): CardStyles | undefined {
	const variables = appearance?.variables ?? {}
	const base = {
		...(variables.colorText && { color: variables.colorText }),
		...(variables.fontFamily && { fontFamily: variables.fontFamily }),
		...(variables.fontSizeBase && { fontSize: variables.fontSizeBase }),
	}
	const derived: CardStyles = {
		...(Object.keys(base).length > 0 && { base }),
		...(variables.colorDanger && { error: { color: variables.colorDanger } }),
		...(variables.colorTextSecondary && { placeholder: { color: variables.colorTextSecondary } }),
	}
	const native = appearance?.adyen?.cardStyles ?? {}
	const merged: CardStyles = {}
	for (const state of ['base', 'error', 'validated', 'placeholder'] as const) {
		if (derived[state] || native[state]) {
			merged[state] = { ...derived[state], ...native[state] }
		}
	}
	return Object.keys(merged).length > 0 ? merged : undefined
}
