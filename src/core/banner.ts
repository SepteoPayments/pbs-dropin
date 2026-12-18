import type { PbsMessages } from '../i18n/messages'
import type { PaymentStatus, PbsErrorCode, PbsMessage } from '../types'

export type PbsBanner = {
	kind: 'success' | 'error'
	text: string
	retry: boolean
	final: boolean
	status?: PaymentStatus
	code?: PbsErrorCode
}

export const RETRY_ERRORS: ReadonlySet<PbsErrorCode> = new Set(['MOUNT_FAILED', 'PAYMENT_ERROR'])
export const RETRY_STATUSES: ReadonlySet<PaymentStatus> = new Set(['REFUSED', 'CANCELLED'])

/**
 * @param banner bandeau courant
 * @param retry relance du formulaire sur la même session
 * @return le message public remis à l'intégrateur
 */
export function toMessage(banner: PbsBanner, retry: () => void): PbsMessage {
	return {
		kind: banner.kind,
		text: banner.text,
		...(banner.status && { status: banner.status }),
		...(banner.code && { code: banner.code }),
		...(banner.retry && { retry }),
	}
}

/**
 * @param code code d'erreur du paquet
 * @param messages textes de la langue affichée
 * @return le texte montré au client final, sans détail technique, ou null quand le client peut continuer
 */
export function displayedError(code: PbsErrorCode, messages: PbsMessages): string | null {
	switch (code) {
		case 'CONFIGURATION_ERROR':
			return null
		case 'INVALID_SESSION':
			return messages.invalidSession
		case 'SESSION_EXPIRED':
			return messages.sessionExpired
		case 'UNKNOWN_PSP':
			return messages.unknownPsp
		case 'SDK_NOT_INSTALLED':
			return messages.sdkNotInstalled
		case 'MOUNT_FAILED':
			return messages.mountFailed
		case 'PAYMENT_ERROR':
			return messages.paymentError
	}
}
