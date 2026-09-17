import type { AdyenTranslations } from './adyen'
import type { AdyenEnvironment } from './enums'
import type { CreateSessionResponse } from './session'
import type { PbsSessionFields } from './session_fields'

export type PbsDropinProps = PbsSessionFields & {
	accessToken: string
	publicStoreId: string
	returnUrl: string
	apiBaseUrl?: string
	adyenClientKey?: string
	adyenEnvironment?: AdyenEnvironment
	adyenTranslations?: AdyenTranslations
	className?: string
	/**
	 * `0` (default): idle, empty shell. Increment (`1`, `2`, …) to POST `/sessions`
	 * with the current props and mount Adyen on success.
	 */
	createSessionKey?: number
	onPaymentCompleted?: (result: { resultCode?: string; sessionId?: string }) => void
	onPaymentFailed?: (result: { resultCode?: string; error?: string }) => void
	onSessionCreated?: (result: CreateSessionResponse) => void
	onSessionCancelled?: () => void
	onError?: (error: Error) => void
}
