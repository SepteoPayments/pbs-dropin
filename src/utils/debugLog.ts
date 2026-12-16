import { PBS_DROPIN_DEBUG_TAG } from '../constants/defaults'

export type DebugLog = (message: string, data?: unknown) => void

/**
 * @param enabled vrai quand l'intégrateur a passé la prop `debug`
 * @return une fonction de journal, muette quand le débogage est coupé
 */
// Crée le journal de débogage du composant, muet par défaut.
export function createDebugLog(enabled: boolean): DebugLog {
	if (!enabled) {
		return () => undefined
	}
	return (message, data) => {
		if (data !== undefined) {
			console.debug(`[${PBS_DROPIN_DEBUG_TAG}] ${message}`, data)
			return
		}
		console.debug(`[${PBS_DROPIN_DEBUG_TAG}] ${message}`)
	}
}
