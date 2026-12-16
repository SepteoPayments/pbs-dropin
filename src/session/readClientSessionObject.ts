import { createPbsError } from '../types/errors'
import type { PbsDropinError } from '../types'

export type ClientSessionFields<T> = { ok: true; session: T } | { ok: false; error: PbsDropinError }

/**
 * @param clientSession chaîne JSON reçue dans la session
 * @param required champs texte obligatoires
 * @param optional champs texte facultatifs
 * @return les champs lus, ou l'erreur INVALID_SESSION du premier champ manquant
 */
// Lit un clientSession JSON fait de champs texte, obligatoires ou facultatifs.
export function readClientSessionObject<T>(
	clientSession: string,
	required: readonly string[],
	optional: readonly string[] = []
): ClientSessionFields<T> {
	let parsed: unknown
	try {
		parsed = JSON.parse(clientSession) as unknown
	} catch {
		return { ok: false, error: createPbsError('INVALID_SESSION', 'clientSession is not valid JSON') }
	}
	if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
		return { ok: false, error: createPbsError('INVALID_SESSION', 'clientSession must be a JSON object') }
	}
	const record = parsed as Record<string, unknown>
	const session: Record<string, string> = {}
	for (const field of required) {
		const value = record[field]
		if (typeof value !== 'string' || value.trim().length === 0) {
			return {
				ok: false,
				error: createPbsError('INVALID_SESSION', `${field} is missing or empty in clientSession`),
			}
		}
		session[field] = value.trim()
	}
	for (const field of optional) {
		const value = record[field]
		if (value === undefined || value === null) {
			continue
		}
		if (typeof value !== 'string' || value.trim().length === 0) {
			return {
				ok: false,
				error: createPbsError('INVALID_SESSION', `${field} must be a non-empty string when present`),
			}
		}
		session[field] = value.trim()
	}
	return { ok: true, session: session as T }
}
