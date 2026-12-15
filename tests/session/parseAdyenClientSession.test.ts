import { describe, expect, it } from 'vitest'
import { parseAdyenClientSession } from '../../src/session/parseAdyenClientSession'
import { adyenClientSessionJson } from '../helpers/dropinProps'

describe('parseAdyenClientSession', () => {
	it('parses a full Adyen clientSession', () => {
		const result = parseAdyenClientSession(adyenClientSessionJson())
		expect(result.ok).toBe(true)
		if (!result.ok) {
			return
		}
		expect(result.session).toEqual({
			id: 'CS1',
			sessionData: 'Ab02data',
			clientKey: 'test_client_key',
			environment: 'test',
			googlePay: undefined,
		})
	})

	it('parses optional googlePay', () => {
		const result = parseAdyenClientSession(
			adyenClientSessionJson({
				googlePay: {
					merchantId: 'mid',
					merchantOrigin: 'pms.exemple.fr',
					authJwt: 'jwt',
				},
			})
		)
		expect(result.ok).toBe(true)
		if (!result.ok) {
			return
		}
		expect(result.session.googlePay).toEqual({
			merchantId: 'mid',
			merchantOrigin: 'pms.exemple.fr',
			authJwt: 'jwt',
		})
	})

	it('rejects invalid JSON', () => {
		const result = parseAdyenClientSession('not-json')
		expect(result.ok).toBe(false)
		if (result.ok) {
			return
		}
		expect(result.error.code).toBe('INVALID_SESSION')
	})

	it('rejects missing clientKey', () => {
		const result = parseAdyenClientSession(
			JSON.stringify({ id: 'CS1', sessionData: 'data', environment: 'test' })
		)
		expect(result.ok).toBe(false)
		if (result.ok) {
			return
		}
		expect(result.error.code).toBe('INVALID_SESSION')
	})

	it('rejects invalid environment', () => {
		const result = parseAdyenClientSession(adyenClientSessionJson({ environment: 'sandbox' }))
		expect(result.ok).toBe(false)
		if (result.ok) {
			return
		}
		expect(result.error.code).toBe('INVALID_SESSION')
	})
})
