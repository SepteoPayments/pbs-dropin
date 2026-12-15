import type { AdyenGooglePayConfig } from '../../types'

type ConfigurationRecord = Record<string, unknown>

/**
 * Merges session `googlePay` onto Adyen's session configuration.
 * Adyen replaces `configuration` wholesale — without the spread, `gatewayMerchantId` is lost.
 */
export function buildGooglePayConfiguration(
	sessionConfiguration: ConfigurationRecord | undefined,
	googlePay: AdyenGooglePayConfig
): ConfigurationRecord {
	return {
		...(sessionConfiguration ?? {}),
		merchantId: googlePay.merchantId,
		merchantOrigin: googlePay.merchantOrigin,
		authJwt: googlePay.authJwt,
	}
}

export function readGooglePayConfigurationFromCheckout(checkout: {
	paymentMethodsResponse?: {
		find?: (type: string) => { configuration?: object } | undefined
	}
}): ConfigurationRecord | undefined {
	const found = checkout.paymentMethodsResponse?.find?.('googlepay')
	const configuration = found?.configuration
	if (!configuration || typeof configuration !== 'object') {
		return undefined
	}
	return { ...(configuration as ConfigurationRecord) }
}
