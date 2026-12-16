import type { Appearance } from '@stripe/stripe-js'
import type { PbsAppearance } from '../../types/appearance'

/**
 * @param appearance personnalisation passée par l'intégrateur
 * @return l'apparence du Payment Element, ou undefined sans personnalisation
 */
// Traduit les jetons communs en apparence Stripe, puis applique l'apparence native.
export function stripeAppearance(appearance: PbsAppearance | undefined): Appearance | undefined {
	const { colorBorder, colorOnPrimary: _onPrimary, ...shared } = appearance?.variables ?? {}
	const native = appearance?.stripe?.appearance
	const variables = { ...shared, ...native?.variables }
	const rules = {
		...(colorBorder && { '.Input': { borderColor: colorBorder }, '.Tab': { borderColor: colorBorder } }),
		...native?.rules,
	}
	const result: Appearance = {
		...native,
		...(Object.keys(variables).length > 0 && { variables }),
		...(Object.keys(rules).length > 0 && { rules }),
	}
	return Object.keys(result).length > 0 ? result : undefined
}
