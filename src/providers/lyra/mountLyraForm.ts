import * as lyraGlue from '@lyracom/embedded-form-glue'
import { mapLyraOrderStatus } from '../../payment/mapLyraOrderStatus'
import type { LyraClientSession } from '../../types'
import type { PbsLyraTheme } from '../../types/appearance'
import { markProvidedTokens } from '../../utils/appearanceStyle'
import type { PaymentOutcome, ProviderMountParams } from '../types'

export interface MountLyraFormParams extends ProviderMountParams {
	session: LyraClientSession
}

type Glue = typeof lyraGlue.default

const THEME_PATH = '/static/js/krypton-client/V4.0/ext/'
const LYRA_THEMES: readonly PbsLyraTheme[] = ['neon', 'classic']

/**
 * @param tag balise à ajouter dans le head
 * @param attributes attributs de la balise, dont l'URL du fichier
 * @return une promesse résolue quand le fichier est chargé
 */
// Ajoute une seule fois un fichier du thème Lyra dans le head et attend son chargement.
function loadThemeFile(tag: 'link' | 'script', attributes: Record<string, string>): Promise<void> {
	const url = attributes.href ?? attributes.src ?? ''
	const existing = [...document.head.querySelectorAll<HTMLElement>('[data-pbs-lyra-theme]')].find(
		node => node.dataset.pbsLyraTheme === url
	)
	if (existing?.dataset.loaded === 'true') {
		return Promise.resolve()
	}
	const node = existing ?? document.createElement(tag)
	return new Promise((resolve, reject) => {
		node.addEventListener('load', () => {
			node.dataset.loaded = 'true'
			resolve()
		})
		// retiré en cas d'échec : un nouvel essai recrée la balise
		node.addEventListener('error', () => {
			node.remove()
			reject(new Error(`Lyra theme file could not be loaded: ${url}`))
		})
		if (!existing) {
			Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value))
			node.dataset.pbsLyraTheme = url
			document.head.appendChild(node)
		}
	})
}

/**
 * @param endpoint domaine des fichiers statiques Lyra, celui de la session
 * @param theme thème Lyra choisi par l'intégrateur
 */
// Charge le thème de Lyra, sans lequel le formulaire s'affiche sans aucun style.
async function loadTheme(endpoint: string, theme: PbsLyraTheme): Promise<void> {
	const name = LYRA_THEMES.includes(theme) ? theme : 'neon'
	const base = new URL(`${THEME_PATH}${name}`, endpoint)
	await Promise.all([
		loadThemeFile('link', { rel: 'stylesheet', href: `${base.href}-reset.min.css` }),
		loadThemeFile('script', { src: `${base.href}.js` }),
	])
}

/**
 * @return l'objet KRGlue du paquet Lyra
 */
// Retrouve KRGlue, exposé sur default ou default.default selon l'interop CommonJS du bundler.
function resolveGlue(): Glue {
	const exported = lyraGlue.default as Glue & { default?: Glue }
	return typeof exported?.loadLibrary === 'function' ? exported : (exported?.default as Glue)
}

/**
 * @param params conteneur, session Lyra, locale, signal d'annulation et remontée des issues
 * @return fonction qui démonte ce que ce montage a créé, et seulement cela
 */
// Monte le formulaire embarqué Lyra et remonte le statut de la commande au paiement.
export async function mountLyraForm(params: MountLyraFormParams): Promise<() => void> {
	const { container, session, locale, signal, report, log, appearance } = params
	const widget = document.createElement('div')
	widget.className = 'pbs-dropin__widget'
	widget.dataset.testid = 'pbs-lyra-form'
	markProvidedTokens(widget, appearance?.variables)
	const form = document.createElement('div')
	form.className = 'kr-smart-form'
	form.setAttribute('kr-card-form-expanded', '')
	widget.appendChild(form)

	let removeForms: (() => void) | null = null
	const unmount = () => {
		removeForms?.()
		removeForms = null
		widget.remove()
	}
	const emit = (outcome: PaymentOutcome) => {
		if (!signal.aborted) {
			report(outcome)
		}
	}

	// scripts servis par Lyra : un réseau coupé ou une CSP fermée les empêche de charger
	const loaded = await loadTheme(session.endpoint, appearance?.lyra?.theme ?? 'neon')
		.then(() => resolveGlue().loadLibrary(session.endpoint, session.publicKey))
		.catch((error: unknown) => {
			emit({
				type: 'error',
				code: 'SDK_NOT_INSTALLED',
				detail: 'Lyra scripts could not be loaded from the session endpoint',
				cause: error instanceof Error ? error.message : undefined,
			})
			return null
		})
	if (!loaded || signal.aborted) {
		return unmount
	}
	const { KR } = loaded

	log('Mounting Lyra embedded form', { locale })
	await KR.setFormConfig({ ...appearance?.lyra?.texts, formToken: session.formToken, 'kr-language': locale })
	await KR.onSubmit(response => {
		const orderStatus = response.clientAnswer?.orderStatus
		const status = mapLyraOrderStatus(orderStatus)
		const transactionId: unknown = response.clientAnswer?.transactions?.[0]?.uuid
		emit(
			status && orderStatus
				? {
						type: 'completed',
						status,
						pspResultCode: orderStatus,
						...(typeof transactionId === 'string' ? { sessionId: transactionId } : {}),
					}
				: {
						type: 'error',
						code: 'PAYMENT_ERROR',
						detail: 'Lyra returned an unexpected order status',
						cause: orderStatus,
					}
		)
		// false : pas de redirection Lyra, le composant affiche le résultat
		return false
	})
	await KR.onError(error => {
		// saisie invalide ou carte refusée : affichées par Lyra, le client peut réessayer
		if (/^(CLIENT_3\d\d|ACQ_)/.test(error.errorCode)) {
			log('Lyra form error left to the form', { errorCode: error.errorCode })
			return
		}
		const cause = `${error.errorCode} ${error.errorMessage}`
		// PSP_108 : formulaire expiré ou déjà payé
		if (error.errorCode === 'PSP_108') {
			emit({
				type: 'error',
				code: 'SESSION_EXPIRED',
				detail: 'The Lyra form token has expired or was already used: create a new session',
				cause,
			})
			return
		}
		emit({ type: 'error', code: 'PAYMENT_ERROR', detail: 'Lyra reported a payment error', cause })
	})
	if (signal.aborted) {
		return unmount
	}

	container.appendChild(widget)
	// KR est global : on ne retire les formulaires qu'une fois les nôtres rendus
	removeForms = () => void KR.removeForms()
	try {
		await KR.renderElements(form)
	} catch (error: unknown) {
		unmount()
		throw error
	}
	if (signal.aborted) {
		unmount()
		return unmount
	}
	emit({ type: 'ready' })
	return unmount
}
