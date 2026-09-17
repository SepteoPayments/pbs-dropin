import { describe, expect, it } from 'vitest'
import { validateSessionFields } from '../../src/validation/validateSessionFields'
import { dropinTestProps } from '../helpers/dropinProps'

describe('validateSessionFields', () => {
	it('requires the access token', () => {
		const errors = validateSessionFields(dropinTestProps({ accessToken: '' }))
		expect(errors.accessToken).toBe('Le jeton d’accès est requis')
	})

	it('requires publicStoreId', () => {
		const errors = validateSessionFields(dropinTestProps({ publicStoreId: '' }))
		expect(errors.publicStoreId).toBeDefined()
	})

	it('requires DELAYED delayHours', () => {
		const errors = validateSessionFields(
			dropinTestProps({ captureMode: 'DELAYED', captureDelayHours: '' })
		)
		expect(errors.captureDelayHours).toBeDefined()
	})

	it('translates validation errors from the locale', () => {
		const errors = validateSessionFields(dropinTestProps({ locale: 'en-US', accessToken: '' }))
		expect(errors.accessToken).toBe('Access token is required')
	})

	it('requires shopper country', () => {
		const errors = validateSessionFields(dropinTestProps({ shopperCountryCode: '' }))
		expect(errors.shopperCountryCode).toBeDefined()
	})
})
