import type { PbsDropinProps } from '../../src/react/props'

export function adyenClientSessionJson(overrides: Record<string, unknown> = {}): string {
	return JSON.stringify({
		id: 'CS1',
		sessionData: 'Ab02data',
		clientKey: 'test_client_key',
		environment: 'test',
		...overrides,
	})
}

export const DROPIN_TEST_PROPS: PbsDropinProps = {
	session: {
		clientSession: adyenClientSessionJson(),
		pspProvider: 'adyen',
	},
	locale: 'fr-FR',
}

export function dropinTestProps(overrides: Partial<PbsDropinProps> = {}): PbsDropinProps {
	return {
		...DROPIN_TEST_PROPS,
		...overrides,
		session: {
			...DROPIN_TEST_PROPS.session,
			...overrides.session,
		},
	}
}
