import { describe, expect, it } from 'vitest'
import { adyenCardStyles, adyenCssProperties } from '../../src/providers/adyen/adyenAppearance'
import { stripeAppearance } from '../../src/providers/stripe/stripeAppearance'
import { packageStyle } from '../../src/utils/appearanceStyle'

const VARIABLES = {
	colorPrimary: '#7c3aed',
	colorText: '#2e1065',
	colorTextSecondary: '#6d28d9',
	colorBorder: '#c4b5fd',
	colorDanger: '#be123c',
	fontFamily: 'Georgia, serif',
	fontSizeBase: '15px',
	borderRadius: '14px',
}

describe('appearance translation', () => {
	it('gives nothing to any PSP when the integrator customizes nothing', () => {
		expect(adyenCssProperties(undefined)).toEqual({})
		expect(adyenCardStyles(undefined)).toBeUndefined()
		expect(stripeAppearance(undefined)).toBeUndefined()
		expect(packageStyle(undefined)).toBeUndefined()
	})

	it('translates the shared tokens into Adyen variables and card field styles', () => {
		const properties = adyenCssProperties({ variables: VARIABLES })
		expect(properties).toMatchObject({
			'--adyen-sdk-color-background-inverse-primary': '#7c3aed',
			'--adyen-sdk-color-outline-primary-active': '#7c3aed',
			'--adyen-sdk-color-label-primary': '#2e1065',
			'--adyen-sdk-color-outline-primary': '#c4b5fd',
			'--adyen-sdk-color-label-critical': '#be123c',
			'--adyen-sdk-border-radius-m': '14px',
			'--adyen-sdk-text-body-font-size': '15px',
			'font-family': 'Georgia, serif',
		})
		expect(adyenCardStyles({ variables: VARIABLES })).toEqual({
			base: { color: '#2e1065', fontFamily: 'Georgia, serif', fontSize: '15px' },
			error: { color: '#be123c' },
			placeholder: { color: '#6d28d9' },
		})
	})

	it('lets the native Adyen settings win over the shared tokens', () => {
		const appearance = {
			variables: VARIABLES,
			adyen: {
				cssVariables: { '--adyen-sdk-border-radius-m': '0' } as Record<`--adyen-sdk-${string}`, string>,
				cardStyles: { base: { color: '#000000' }, validated: { color: '#15803d' } },
			},
		}
		expect(adyenCssProperties(appearance)['--adyen-sdk-border-radius-m']).toBe('0')
		expect(adyenCardStyles(appearance)).toMatchObject({
			base: { color: '#000000', fontFamily: 'Georgia, serif' },
			validated: { color: '#15803d' },
		})
	})

	it('translates the shared tokens into a Stripe appearance, native settings last', () => {
		expect(stripeAppearance({ variables: VARIABLES })).toEqual({
			variables: {
				colorPrimary: '#7c3aed',
				colorText: '#2e1065',
				colorTextSecondary: '#6d28d9',
				colorDanger: '#be123c',
				fontFamily: 'Georgia, serif',
				fontSizeBase: '15px',
				borderRadius: '14px',
			},
			rules: { '.Input': { borderColor: '#c4b5fd' }, '.Tab': { borderColor: '#c4b5fd' } },
		})
		const native = stripeAppearance({
			variables: VARIABLES,
			stripe: { appearance: { theme: 'night', variables: { borderRadius: '0' }, rules: { '.Input': { padding: '4px' } } } },
		})
		expect(native?.theme).toBe('night')
		expect(native?.variables?.borderRadius).toBe('0')
		expect(native?.variables?.colorPrimary).toBe('#7c3aed')
		expect(native?.rules?.['.Input']).toEqual({ padding: '4px' })
	})

	it('exposes the shared tokens as package CSS variables', () => {
		expect(packageStyle({ colorPrimary: '#7c3aed', borderRadius: '14px', colorText: '' })).toEqual({
			'--pbs-color-primary': '#7c3aed',
			'--pbs-radius': '14px',
		})
	})
})
