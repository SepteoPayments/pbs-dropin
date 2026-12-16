import type { PaymentStatus, PbsDropinError, PbsErrorCode } from '../types'
import type { PbsAppearance } from '../types/appearance'
import type { DebugLog } from '../utils/debugLog'

export type PaymentOutcome =
	// quiet : annulation sans bandeau, le formulaire reste utilisable
	| { type: 'completed'; status: PaymentStatus; pspResultCode: string; sessionId?: string; quiet?: boolean }
	| { type: 'error'; code: PbsErrorCode; detail: string; cause?: string }
	| { type: 'ready' }

export interface ProviderMountParams {
	container: HTMLElement
	locale: string
	payLabel: string
	// vrai quand l'intégrateur a remplacé le texte du bouton de paiement
	payLabelCustom?: boolean
	appearance?: PbsAppearance
	signal: AbortSignal
	log: DebugLog
	report: (outcome: PaymentOutcome) => void
}

export type ProviderMount = (params: ProviderMountParams) => Promise<() => void>

export type PreparedProvider =
	| { ok: true; load: () => Promise<ProviderMount> }
	| { ok: false; error: PbsDropinError }

export type ProviderEntry = (clientSession: string) => PreparedProvider
