import type { PaymentStatus } from '../types'

const AUTHORISED = new Set(['Authorised'])
const PENDING = new Set(['Pending', 'Received', 'PartiallyAuthorised'])
const REFUSED = new Set(['Refused'])
const CANCELLED = new Set(['Cancelled'])

/**
 * Maps Adyen `resultCode` to the neutral package status.
 * Returns `null` when the code should surface as `PAYMENT_ERROR` (e.g. `Error`).
 */
export function mapAdyenResultCode(resultCode: string): PaymentStatus | null {
	if (AUTHORISED.has(resultCode)) {
		return 'AUTHORISED'
	}
	if (PENDING.has(resultCode)) {
		return 'PENDING'
	}
	if (REFUSED.has(resultCode)) {
		return 'REFUSED'
	}
	if (CANCELLED.has(resultCode)) {
		return 'CANCELLED'
	}
	return null
}
