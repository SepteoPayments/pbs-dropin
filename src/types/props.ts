import type { PaymentStatus } from './enums'
import type { PbsDropinError } from './errors'
import type { PbsSessionProp } from './session'

export type PbsDropinProps = {
	/** Copy of `clientSession` + `pspProvider` from the session API response. */
	session: PbsSessionProp
	/** UI locale (e.g. `fr-FR`). Default `fr-FR`. */
	locale?: string
	className?: string
	/** Client-side display only — webhook remains the source of truth. */
	onPaymentCompleted?: (result: { status: PaymentStatus }) => void
	onError?: (error: PbsDropinError) => void
}
