import { describe, expect, it } from 'vitest'
import { mapAdyenResultCode } from '../../src/payment/mapAdyenResultCode'

describe('mapAdyenResultCode', () => {
	it('maps authorised and pending families', () => {
		expect(mapAdyenResultCode('Authorised')).toBe('AUTHORISED')
		expect(mapAdyenResultCode('Pending')).toBe('PENDING')
		expect(mapAdyenResultCode('Received')).toBe('PENDING')
		expect(mapAdyenResultCode('PartiallyAuthorised')).toBe('PENDING')
	})

	it('maps refused and cancelled', () => {
		expect(mapAdyenResultCode('Refused')).toBe('REFUSED')
		expect(mapAdyenResultCode('Cancelled')).toBe('CANCELLED')
	})

	it('returns null for Error and unknown codes', () => {
		expect(mapAdyenResultCode('Error')).toBeNull()
		expect(mapAdyenResultCode('Unknown')).toBeNull()
	})
})
