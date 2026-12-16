import {
	loadStripe,
	type StripeElementLocale,
	type StripeError,
	type StripePaymentElement,
} from '@stripe/stripe-js'
import { mapStripeStatus } from '../../payment/mapStripeStatus'
import type { StripeClientSession } from '../../types'
import type { PaymentOutcome, ProviderMountParams } from '../types'
import { stripeAppearance } from './stripeAppearance'

export interface MountStripePaymentParams extends ProviderMountParams {
	session: StripeClientSession
}

const REDIRECT_PARAMS = ['payment_intent', 'payment_intent_client_secret', 'redirect_status'] as const

const USED_STATUSES = new Set(['succeeded', 'canceled', 'processing', 'requires_capture'])

const STRIPE_LOCALE_VARIANTS = new Set(['en-AU', 'en-CA', 'en-NZ', 'en-GB', 'es-419', 'fr-CA', 'pt-BR', 'zh-HK', 'zh-TW'])

/**
 * @param locale locale du composant, par exemple `fr-FR`
 * @return la locale attendue par Stripe Elements
 */
// Garde la langue seule, sauf pour les variantes que Stripe connaît.
export function toStripeLocale(locale: string): StripeElementLocale {
	if (STRIPE_LOCALE_VARIANTS.has(locale)) {
		return locale as StripeElementLocale
	}
	return (locale.split('-')[0]?.toLowerCase() || 'auto') as StripeElementLocale
}

/**
 * @param paymentIntent PaymentIntent renvoyé par Stripe
 * @return l'issue neutre du paiement
 */
// Traduit un statut de PaymentIntent en issue neutre, ou en erreur s'il n'est pas attendu.
function toOutcome(paymentIntent: { id: string; status: string } | undefined): PaymentOutcome {
	const neutral = mapStripeStatus(paymentIntent?.status)
	if (neutral && paymentIntent) {
		return { type: 'completed', status: neutral, pspResultCode: paymentIntent.status, sessionId: paymentIntent.id }
	}
	return {
		type: 'error',
		code: 'PAYMENT_ERROR',
		detail: 'Stripe returned an unexpected PaymentIntent status',
		cause: paymentIntent?.status,
	}
}

/**
 * @param error erreur Stripe
 * @return le texte brut de Stripe, code compris
 */
// Met en forme le détail brut d'une erreur Stripe pour le champ cause.
function stripeCause(error: StripeError): string {
	return [error.code ?? error.type, error.message].filter(Boolean).join(' ')
}

/**
 * @param error erreur Stripe
 * @return vrai si le PaymentIntent ne peut plus être payé (déjà payé, annulé ou inconnu)
 */
// Reconnaît les erreurs Stripe qui demandent une nouvelle session.
function isSessionError(error: StripeError): boolean {
	return error.code === 'payment_intent_unexpected_state' || error.code === 'resource_missing'
}

const SESSION_EXPIRED = {
	type: 'error',
	code: 'SESSION_EXPIRED',
	detail: 'The Stripe PaymentIntent can no longer be paid: create a new session',
} as const

// Retire de l'URL les paramètres de retour Stripe, en gardant ceux de l'intégrateur.
function removeRedirectParams(): void {
	const url = new URL(window.location.href)
	REDIRECT_PARAMS.forEach(name => url.searchParams.delete(name))
	window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
}

/**
 * @param params conteneur, session Stripe, locale, libellé du bouton, signal d'annulation et remontée des issues
 * @return fonction qui démonte ce que ce montage a créé, et seulement cela
 */
// Monte le Payment Element Stripe et son bouton, ou termine le retour d'une redirection.
export async function mountStripePayment(params: MountStripePaymentParams): Promise<() => void> {
	const { container, session, locale, payLabel, signal, report, log, appearance } = params
	const widget = document.createElement('div')
	widget.className = 'pbs-dropin__widget'
	widget.dataset.testid = 'pbs-stripe-payment'

	let element: StripePaymentElement | null = null
	const unmount = () => {
		element?.destroy()
		element = null
		widget.remove()
	}
	const emit = (outcome: PaymentOutcome) => {
		if (!signal.aborted) {
			report(outcome)
		}
	}

	// Stripe.js vient de js.stripe.com : un réseau coupé ou une CSP fermée l'empêche de charger
	const stripe = await loadStripe(
		session.publishableKey,
		session.stripeAccount ? { stripeAccount: session.stripeAccount } : undefined
	).catch(() => null)
	if (signal.aborted) {
		return unmount
	}
	if (!stripe) {
		emit({ type: 'error', code: 'SDK_NOT_INSTALLED', detail: 'Stripe.js could not be loaded from js.stripe.com' })
		return unmount
	}

	const returnSecret = new URLSearchParams(window.location.search).get('payment_intent_client_secret')
	// un retour qui n'appartient pas au PaymentIntent de la session est ignoré
	if (returnSecret && returnSecret !== session.clientSecret) {
		log('Ignoring a redirect return of another PaymentIntent')
		removeRedirectParams()
	}
	if (returnSecret === session.clientSecret) {
		log('Completing Stripe redirect return')
		const { paymentIntent, error } = await stripe.retrievePaymentIntent(returnSecret)
		// retirés une fois l'issue connue : un remontage entre-temps relit le même retour
		removeRedirectParams()
		if (error) {
			emit(
				isSessionError(error)
					? { ...SESSION_EXPIRED, cause: stripeCause(error) }
					: { type: 'error', code: 'PAYMENT_ERROR', detail: 'Stripe PaymentIntent could not be read', cause: stripeCause(error) }
			)
			return unmount
		}
		emit(toOutcome(paymentIntent))
		return unmount
	}

	log('Mounting Stripe Payment Element', { locale, connectedAccount: Boolean(session.stripeAccount) })
	const styled = stripeAppearance(appearance)
	const fonts = appearance?.stripe?.fonts
	const elements = stripe.elements({
		clientSecret: session.clientSecret,
		locale: toStripeLocale(locale),
		...(styled && { appearance: styled }),
		...(fonts && { fonts }),
	})
	element = elements.create('payment', appearance?.stripe?.paymentElement)
	element.on('ready', () => emit({ type: 'ready' }))
	element.on('loaderror', event => {
		const cause = stripeCause(event.error)
		void (async () => {
			// Stripe ne donne pas de code ici : l'état du PaymentIntent dit s'il est déjà utilisé
			const { paymentIntent } = await stripe.retrievePaymentIntent(session.clientSecret)
			const used = paymentIntent ? USED_STATUSES.has(paymentIntent.status) : false
			emit(
				isSessionError(event.error) || used
					? { ...SESSION_EXPIRED, cause }
					: { type: 'error', code: 'MOUNT_FAILED', detail: 'Stripe Payment Element could not load', cause }
			)
		})()
	})

	const form = document.createElement('form')
	form.className = 'pbs-dropin__stripe-form'
	const fields = document.createElement('div')
	const button = document.createElement('button')
	button.type = 'submit'
	button.className = 'pbs-dropin__pay-button'
	button.textContent = payLabel
	form.append(fields, button)
	form.addEventListener('submit', event => {
		event.preventDefault()
		button.disabled = true
		void (async () => {
			const { error, paymentIntent } = await stripe.confirmPayment({
				elements,
				confirmParams: { return_url: session.returnUrl },
				redirect: 'if_required',
			})
			// erreurs de carte et de saisie : affichées par Stripe dans le formulaire
			if (error?.type === 'card_error' || error?.type === 'validation_error') {
				log('Stripe error left to the form', { type: error.type, code: error.code })
				button.disabled = false
				return
			}
			if (error) {
				button.disabled = false
				emit(
					isSessionError(error)
						? { ...SESSION_EXPIRED, cause: stripeCause(error) }
						: { type: 'error', code: 'PAYMENT_ERROR', detail: 'Stripe reported a payment error', cause: stripeCause(error) }
				)
				return
			}
			// étape en plus abandonnée (QR code, wallet fermé) : le client peut choisir à nouveau
			if (paymentIntent?.status === 'requires_action') {
				log('Additional payment step closed by the shopper')
				button.disabled = false
				return
			}
			emit(toOutcome(paymentIntent))
		})()
	})

	widget.appendChild(form)
	container.appendChild(widget)
	element.mount(fields)
	return unmount
}
