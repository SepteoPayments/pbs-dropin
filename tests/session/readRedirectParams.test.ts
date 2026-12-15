import { describe, expect, it } from 'vitest'
import { readAdyenRedirectParams } from '../../src/session/readRedirectParams'

describe('readAdyenRedirectParams', () => {
	it('reads sessionId and redirectResult', () => {
		expect(readAdyenRedirectParams('?sessionId=CS1&redirectResult=abc')).toEqual({
			sessionId: 'CS1',
			redirectResult: 'abc',
		})
	})

	it('returns null when a param is missing', () => {
		expect(readAdyenRedirectParams('?sessionId=CS1')).toBeNull()
		expect(readAdyenRedirectParams('')).toBeNull()
	})
})
