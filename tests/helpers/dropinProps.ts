import type { PbsDropinProps } from '../../src/types'

export const DROPIN_TEST_PROPS: PbsDropinProps = {
	accessToken: 'token',
	publicStoreId: 'store-1',
	returnUrl: 'https://exemple.fr/retour',
	apiBaseUrl: 'https://example.test',
	adyenClientKey: 'test_key',
	amount: '10',
	currency: 'EUR',
	reference: 'test-session-001',
	shopperCountryCode: 'FR',
	captureMode: 'IMMEDIATE',
	captureDelayHours: '',
	preAuth: false,
	moto: false,
	tokenizationEnabled: false,
	shopperReference: '',
	recurringModel: 'CARD_ON_FILE',
	consentMode: 'ASK_FOR_CONSENT',
	locale: 'fr-FR',
	createSessionKey: 0,
}

export function dropinTestProps(overrides: Partial<PbsDropinProps> = {}): PbsDropinProps {
	return {
		...DROPIN_TEST_PROPS,
		...overrides,
	}
}
