import { describe, expect, it } from 'vitest'
import { toCreateSessionRequest } from '../../src/mappers/toCreateSessionRequest'
import type { PbsDropinProps } from '../../src/types'
import { dropinTestProps } from '../helpers/dropinProps'

function props(overrides: Partial<PbsDropinProps> = {}): PbsDropinProps {
	return dropinTestProps(overrides)
}

describe('toCreateSessionRequest', () => {
	it('maps major units to cents in the session payload', () => {
		const request = toCreateSessionRequest(props({ amount: '100', captureMode: 'MANUAL' }))
		expect(request.amount).toEqual({ value: 10000, currency: 'EUR' })
		expect(request.capture).toEqual({ mode: 'MANUAL' })
		expect(request.tokenization).toBeNull()
		expect(request.moto).toBe(false)
		expect(request.preAuth).toBe(false)
		expect(request.publicStoreId).toBe('store-1')
		expect(request.reference).toBe('test-session-001')
	})

	it('adds delayHours when capture is DELAYED', () => {
		const request = toCreateSessionRequest(
			props({ captureMode: 'DELAYED', captureDelayHours: '48' })
		)
		expect(request.capture).toEqual({ mode: 'DELAYED', delayHours: 48 })
	})

	it('maps tokenization when enabled', () => {
		const request = toCreateSessionRequest(
			props({
				tokenizationEnabled: true,
				shopperReference: 'shopper-42',
				recurringModel: 'SUBSCRIPTION',
			})
		)
		expect(request.tokenization).toEqual({
			shopperReference: 'shopper-42',
			recurringModel: 'SUBSCRIPTION',
			consentMode: 'ASK_FOR_CONSENT',
		})
	})

	it('maps preAuth only with MANUAL capture', () => {
		const ignored = toCreateSessionRequest(props({ preAuth: true, moto: false }))
		expect(ignored.preAuth).toBe(false)
		expect(ignored.capture).toEqual({ mode: 'IMMEDIATE' })

		const preAuth = toCreateSessionRequest(
			props({ preAuth: true, moto: false, captureMode: 'MANUAL' })
		)
		expect(preAuth.preAuth).toBe(true)
		expect(preAuth.capture).toEqual({ mode: 'MANUAL' })
	})

	it('omits empty shopperCountryCode', () => {
		const request = toCreateSessionRequest(props({ shopperCountryCode: '  ' }))
		expect(request.shopperCountryCode).toBeUndefined()
	})

	it('omits locale from the public session payload', () => {
		const request = toCreateSessionRequest(props({ locale: 'en-US' }))
		expect(request).not.toHaveProperty('locale')
		expect(request).not.toHaveProperty('shopperLocale')
	})

	it('uses lineItems from props when provided', () => {
		const request = toCreateSessionRequest(
			props({
				lineItems: [
					{
						id: 'ROOM-1',
						description: 'Massage 60 min',
						quantity: 1,
						amountIncludingTax: 10000,
					},
				],
			})
		)
		expect(request.lineItems).toEqual([
			{
				id: 'ROOM-1',
				description: 'Massage 60 min',
				quantity: 1,
				amountIncludingTax: 10000,
			},
		])
		expect(request.shopperCountryCode).toBe('FR')
	})
})
