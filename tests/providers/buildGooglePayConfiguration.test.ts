import { describe, expect, it } from 'vitest'
import { buildGooglePayConfiguration } from '../../src/providers/adyen/buildGooglePayConfiguration'

describe('buildGooglePayConfiguration', () => {
	it('merges session googlePay onto Adyen configuration without dropping gatewayMerchantId', () => {
		const merged = buildGooglePayConfiguration(
			{ gatewayMerchantId: 'Septeo', merchantId: 'from-session' },
			{
				merchantId: 'mid',
				merchantOrigin: 'pms.exemple.fr',
				authJwt: 'jwt',
			}
		)
		expect(merged).toEqual({
			gatewayMerchantId: 'Septeo',
			merchantId: 'mid',
			merchantOrigin: 'pms.exemple.fr',
			authJwt: 'jwt',
		})
	})
})
