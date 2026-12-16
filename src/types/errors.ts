import type { PbsErrorCode } from './enums'

export interface PbsDropinError {
	code: PbsErrorCode
	message: string
	// texte brut renvoyé par le PSP, quand l'erreur vient de lui
	cause?: string
	// vrai quand une nouvelle session ou un nouvel essai peut réussir
	retryable: boolean
}

const RETRYABLE: ReadonlySet<PbsErrorCode> = new Set(['SESSION_EXPIRED', 'MOUNT_FAILED', 'PAYMENT_ERROR'])

/**
 * @param code code d'erreur du paquet
 * @param message description en anglais, pour le développeur
 * @param cause texte brut du PSP, s'il y en a un
 * @return l'erreur remise à `onError`
 */
// Construit une erreur du paquet, en déduisant du code si un nouvel essai a un sens.
export function createPbsError(code: PbsErrorCode, message: string, cause?: string): PbsDropinError {
	const error: PbsDropinError = { code, message, retryable: RETRYABLE.has(code) }
	if (cause !== undefined && cause.length > 0) {
		error.cause = cause
	}
	return error
}
