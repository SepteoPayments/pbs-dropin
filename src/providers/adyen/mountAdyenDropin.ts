import {
	AdyenCheckout,
	Dropin,
	type CoreConfiguration,
	type DropinConfiguration,
	type PaymentCompletedData,
	type PaymentFailedData,
} from '@adyen/adyen-web'
import '@adyen/adyen-web/styles/adyen.css'
import { mapAdyenResultCode } from '../../payment/mapAdyenResultCode'
import { readAdyenRedirectParams } from '../../session/readRedirectParams'
import type { AdyenClientSession } from '../../types'
import type { PaymentOutcome, ProviderMountParams } from '../types'
import {
	buildGooglePayConfiguration,
	readGooglePayConfigurationFromCheckout,
} from './buildGooglePayConfiguration'
import { markProvidedTokens } from '../../utils/appearanceStyle'
import { adyenCardStyles, adyenCssProperties } from './adyenAppearance'
import { ADYEN_COMPONENTS, findUnsupportedPaymentMethods } from './adyenComponents'
import { hideUnusableGooglePay } from './hideUnusableGooglePay'

export interface MountAdyenDropinParams extends ProviderMountParams {
	session: AdyenClientSession
}

const REDIRECT_PARAMS = ['sessionId', 'redirectResult'] as const

/**
 * @param resultCode `resultCode` renvoyé par Adyen
 * @param sessionId identifiant de la session Adyen
 * @return l'issue neutre du paiement
 */
// Traduit un resultCode Adyen en issue neutre, ou en erreur s'il n'est pas connu.
function toOutcome(resultCode: string, sessionId: string): PaymentOutcome {
	const status = mapAdyenResultCode(resultCode)
	if (status) {
		return { type: 'completed', status, pspResultCode: resultCode, sessionId }
	}
	return {
		type: 'error',
		code: 'PAYMENT_ERROR',
		detail: 'Adyen returned an unexpected result code',
		cause: resultCode,
	}
}

/**
 * @param error erreur remontée par Adyen Web
 * @return le code d'erreur de l'API Adyen, s'il y en a un
 */
// Lit le code d'erreur de l'API Adyen porté par une erreur d'Adyen Web.
function adyenApiErrorCode(error: Error | null): string | undefined {
	const cause = (error as { cause?: { errorCode?: unknown } } | null)?.cause
	return typeof cause?.errorCode === 'string' ? cause.errorCode : undefined
}

/**
 * @param error erreur remontée par Adyen Web
 * @return vrai si Adyen refuse la session elle-même (expirée, déjà utilisée ou inconnue)
 */
// Reconnaît les erreurs de session de l'API Adyen, de la famille 14_.
function isSessionError(error: Error | null): boolean {
	return adyenApiErrorCode(error)?.startsWith('14_') ?? false
}

// issue de chaque retour de redirection déjà soumis, partagée par les montages suivants
const REDIRECT_OUTCOMES = new Map<string, Promise<PaymentOutcome>>()

/**
 * @param error erreur remontée par Adyen Web
 * @return le texte brut d'Adyen, code compris
 */
// Met en forme le détail brut d'une erreur Adyen pour le champ cause.
function adyenCause(error: Error | null): string | undefined {
	if (!error) {
		return undefined
	}
	const code = adyenApiErrorCode(error)
	return code ? `${code} ${error.message}` : error.message
}

const SESSION_EXPIRED: Omit<Extract<PaymentOutcome, { type: 'error' }>, 'cause'> = {
	type: 'error',
	code: 'SESSION_EXPIRED',
	detail: 'The Adyen session has expired, was already used or is unknown: create a new session',
}

// Retire de l'URL les paramètres de retour Adyen, en gardant ceux de l'intégrateur.
function removeRedirectParams(): void {
	const url = new URL(window.location.href)
	REDIRECT_PARAMS.forEach(name => url.searchParams.delete(name))
	window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
}

/**
 * @param params conteneur, session Adyen, locale, signal d'annulation et remontée des issues
 * @return fonction qui démonte ce que ce montage a créé, et seulement cela
 */
// Monte le Drop-in Adyen d'une session, ou termine le retour d'une redirection.
export async function mountAdyenDropin(params: MountAdyenDropinParams): Promise<() => void> {
	const { container, session, locale, signal, report, log, appearance, payLabel, payLabelCustom } = params
	const returned = readAdyenRedirectParams()
	// un retour qui n'appartient pas à la session montée est ignoré
	const redirect = returned?.sessionId === session.id ? returned : null
	if (returned && !redirect) {
		log('Ignoring a redirect return of another session')
		removeRedirectParams()
	}
	const sessionId = session.id
	const widget = document.createElement('div')
	widget.className = 'pbs-dropin__widget'
	widget.dataset.testid = 'pbs-adyen-dropin'
	for (const [name, value] of Object.entries(adyenCssProperties(appearance))) {
		widget.style.setProperty(name, value)
	}
	markProvidedTokens(widget, appearance?.variables)

	let dropin: Dropin | null = null
	const unmount = () => {
		dropin?.unmount?.()
		dropin = null
		widget.remove()
	}

	let setupDone = false
	let setupError: Error | null = null
	const emit = (outcome: PaymentOutcome) => {
		if (!signal.aborted) {
			report(outcome)
		}
	}
	// en retour de redirection, l'issue est partagée au lieu d'être remontée directement
	let settleRedirect: ((outcome: PaymentOutcome) => void) | null = null
	const deliver = (outcome: PaymentOutcome) => (settleRedirect ? settleRedirect(outcome) : emit(outcome))

	// texte du bouton remplacé par l'intégrateur, sauf s'il le règle lui-même dans les traductions Adyen
	const nativeTranslations = appearance?.adyen?.translations
	const translations =
		payLabelCustom || nativeTranslations
			? {
					...nativeTranslations,
					...(payLabelCustom && {
						[locale]: { payButton: payLabel, ...nativeTranslations?.[locale] },
					}),
				}
			: undefined

	const core = {
		clientKey: session.clientKey,
		environment: session.environment,
		locale,
		...(translations && { translations }),
		onPaymentCompleted: (result: PaymentCompletedData) => {
			// paiement partiel (carte cadeau, ANCV) : le Drop-in demande le reste, ce n'est pas une fin
			if (result.resultCode === 'PartiallyAuthorised') {
				log('Partial payment, waiting for the remaining amount')
				return
			}
			deliver(toOutcome(result.resultCode, sessionId))
		},
		onPaymentFailed: (result?: PaymentFailedData) => {
			// sans resultCode : erreur technique déjà remontée par onError
			if (!result?.resultCode) {
				log('Payment failure without resultCode ignored')
				return
			}
			deliver(toOutcome(result.resultCode, sessionId))
		},
		onError: (error: Error) => {
			// feuille de paiement fermée : annulation remontée sans bandeau, le client choisit à nouveau
			if (error.name === 'CANCEL') {
				log('Payment sheet closed by the shopper')
				emit({ type: 'completed', status: 'CANCELLED', pspResultCode: 'CANCEL', sessionId, quiet: true })
				return
			}
			// pendant l'initialisation, l'échec est remonté une seule fois par le catch
			if (!setupDone) {
				setupError = error
				return
			}
			if (isSessionError(error)) {
				deliver({ ...SESSION_EXPIRED, cause: adyenCause(error) })
				return
			}
			deliver({ type: 'error', code: 'PAYMENT_ERROR', detail: 'Adyen reported a payment error', cause: adyenCause(error) })
		},
	}

	try {
		if (redirect) {
			// soumis une seule fois ; les paramètres ne quittent l'URL qu'une fois l'issue connue
			let pending = REDIRECT_OUTCOMES.get(redirect.redirectResult)
			if (!pending) {
				log('Completing Adyen redirect return', { sessionId: redirect.sessionId })
				pending = new Promise<PaymentOutcome>(resolve => (settleRedirect = resolve))
				REDIRECT_OUTCOMES.set(redirect.redirectResult, pending)
				const checkout = await AdyenCheckout({
					...core,
					session: { id: redirect.sessionId },
				} satisfies CoreConfiguration)
				setupDone = true
				await checkout.submitDetails({ details: { redirectResult: redirect.redirectResult } })
			}
			const outcome = await pending
			removeRedirectParams()
			emit(outcome)
			return unmount
		}

		log('Mounting Adyen drop-in', {
			sessionId: session.id,
			environment: session.environment,
			hasGooglePay: Boolean(session.googlePay),
			locale,
		})
		const checkout = await AdyenCheckout({
			...core,
			session: { id: session.id, sessionData: session.sessionData },
		} satisfies CoreConfiguration)
		setupDone = true
		if (signal.aborted) {
			return unmount
		}
		if (setupError) {
			log('Non-blocking error during Adyen setup', { message: (setupError as Error).message })
		}

		const unusableBrands = hideUnusableGooglePay(
			checkout as unknown as Parameters<typeof hideUnusableGooglePay>[0]
		)
		if (unusableBrands) {
			emit({
				type: 'error',
				code: 'CONFIGURATION_ERROR',
				detail:
					'Google Pay is enabled on the Adyen store but none of its brands is a Google Pay card network: Google Pay was hidden, the other payment methods stay available',
				cause: `googlepay brands: ${unusableBrands.join(', ')}`,
			})
		}

		const cardStyles = adyenCardStyles(appearance)
		const dropinConfiguration: DropinConfiguration = {
			showPayButton: true,
			paymentMethodComponents: ADYEN_COMPONENTS,
			onReady: () => emit({ type: 'ready' }),
			disableFinalAnimation: false,
			showStoredPaymentMethods: true,
			showPaymentMethods: true,
			...appearance?.adyen?.dropin,
			paymentMethodsConfiguration: {
				...appearance?.adyen?.paymentMethodsConfiguration,
				card: {
					hasHolderName: true,
					holderNameRequired: true,
					...appearance?.adyen?.paymentMethodsConfiguration?.card,
					...(cardStyles && { styles: cardStyles }),
				},
			},
		}
		if (session.googlePay) {
			const googlePayConfiguration = buildGooglePayConfiguration(
				readGooglePayConfigurationFromCheckout(checkout),
				session.googlePay
			)
			dropinConfiguration.paymentMethodsConfiguration = {
				...dropinConfiguration.paymentMethodsConfiguration,
				googlepay: {
					...appearance?.adyen?.paymentMethodsConfiguration?.googlepay,
					// les typings Adyen exigent gatewayMerchantId, fourni par la configuration de la session
					configuration: googlePayConfiguration as {
						gatewayMerchantId: string
						merchantId?: string
						merchantName?: string
						merchantOrigin?: string
						authJwt?: string
					},
				},
			}
		}

		container.appendChild(widget)
		dropin = new Dropin(checkout, dropinConfiguration).mount(widget)
		const unsupported = findUnsupportedPaymentMethods(
			checkout as unknown as Parameters<typeof findUnsupportedPaymentMethods>[0]
		)
		if (unsupported.length > 0) {
			emit({
				type: 'error',
				code: 'CONFIGURATION_ERROR',
				detail: 'Some payment methods of the session are not bundled in pbs-dropin and were not displayed',
				cause: `adyen payment methods not bundled: ${unsupported.join(', ')}`,
			})
		}
		return unmount
	} catch (error: unknown) {
		setupDone = true
		const failure = setupError ?? (error instanceof Error ? error : null)
		log('Adyen drop-in mount failed', { cause: adyenCause(failure) })
		const outcome: PaymentOutcome = isSessionError(failure)
			? { ...SESSION_EXPIRED, cause: adyenCause(failure) }
			: { type: 'error', code: 'MOUNT_FAILED', detail: 'Adyen checkout could not be created', cause: adyenCause(failure) }
		// affecté dans le constructeur de la promesse : TypeScript ne le voit pas
		const settle = settleRedirect as ((outcome: PaymentOutcome) => void) | null
		if (settle) {
			settle(outcome)
			removeRedirectParams()
		}
		emit(outcome)
		return unmount
	}
}
