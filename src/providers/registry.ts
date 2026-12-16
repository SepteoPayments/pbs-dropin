import { parseAdyenClientSession } from '../session/parseAdyenClientSession'
import { readClientSessionObject } from '../session/readClientSessionObject'
import type { LyraClientSession, StripeClientSession } from '../types'
import { createPbsError } from '../types/errors'
import type { ProviderEntry } from './types'

/**
 * @param value adresse lue dans la session
 * @return true si c'est une URL https valide
 */
// Vérifie qu'une adresse de la session est une URL https, avant d'y charger un script.
function isHttpsUrl(value: string): boolean {
	try {
		return new URL(value).protocol === 'https:'
	} catch {
		return false
	}
}

const PROVIDERS: Record<string, ProviderEntry> = {
	adyen: clientSession => {
		const parsed = parseAdyenClientSession(clientSession)
		if (!parsed.ok) {
			return parsed
		}
		return {
			ok: true,
			load: async () => {
				const { mountAdyenDropin } = await import('./adyen/mountAdyenDropin')
				return params => mountAdyenDropin({ ...params, session: parsed.session })
			},
		}
	},
	stripe: clientSession => {
		const parsed = readClientSessionObject<StripeClientSession>(
			clientSession,
			['publishableKey', 'clientSecret', 'returnUrl'],
			['stripeAccount']
		)
		if (!parsed.ok) {
			return parsed
		}
		return {
			ok: true,
			load: async () => {
				const { mountStripePayment } = await import('./stripe/mountStripePayment')
				return params => mountStripePayment({ ...params, session: parsed.session })
			},
		}
	},
	lyra: clientSession => {
		const parsed = readClientSessionObject<LyraClientSession>(clientSession, [
			'endpoint',
			'publicKey',
			'formToken',
		])
		if (!parsed.ok) {
			return parsed
		}
		if (!isHttpsUrl(parsed.session.endpoint)) {
			return { ok: false, error: createPbsError('INVALID_SESSION', 'Lyra endpoint must be an https URL') }
		}
		return {
			ok: true,
			load: async () => {
				const { mountLyraForm } = await import('./lyra/mountLyraForm')
				return params => mountLyraForm({ ...params, session: parsed.session })
			},
		}
	},
}

/**
 * @param pspProvider valeur `pspProvider` de la réponse de session, déjà normalisée
 * @return l'entrée du PSP, ou null si le PSP n'est pas pris en charge
 */
// Retrouve le module du PSP : lecture de session immédiate, SDK chargé à la demande.
export function resolveProvider(pspProvider: string): ProviderEntry | null {
	return Object.prototype.hasOwnProperty.call(PROVIDERS, pspProvider)
		? (PROVIDERS[pspProvider] ?? null)
		: null
}
