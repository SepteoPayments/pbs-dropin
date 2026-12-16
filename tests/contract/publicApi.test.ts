import { describe, expect, it, vi } from 'vitest'

vi.mock('@adyen/adyen-web', async () => (await import('../helpers/adyenSdkMock')).adyenModule())
vi.mock('@adyen/adyen-web/styles/adyen.css', () => ({}))

describe('public contract of the package', () => {
	it('keeps every runtime export of 1.0.0', async () => {
		const api = await import('../../src/index')

		expect(Object.keys(api).sort()).toEqual(
			expect.arrayContaining([
				'PBS_UI_LOCALES',
				'PbsDropin',
				'createPbsError',
				'mapAdyenResultCode',
				'parseAdyenClientSession',
			])
		)
		expect(typeof api.PbsDropin).toBe('function')
	})

	it('keeps code and message on errors and adds retryable, plus cause when the PSP gave one', async () => {
		const { createPbsError } = await import('../../src/index')

		expect(createPbsError('INVALID_SESSION', 'm')).toEqual({ code: 'INVALID_SESSION', message: 'm', retryable: false })
		expect(createPbsError('SESSION_EXPIRED', 'm', '14_0422 invalid')).toEqual({
			code: 'SESSION_EXPIRED',
			message: 'm',
			cause: '14_0422 invalid',
			retryable: true,
		})
	})
})
