import {
	AdyenCheckout,
	Dropin,
	type CoreConfiguration,
	type DropinConfiguration,
	type PaymentCompletedData,
	type PaymentFailedData,
} from '@adyen/adyen-web/auto'
import '@adyen/adyen-web/styles/adyen.css'
import type { PbsMessages } from '../../i18n/messages'
import { mapAdyenResultCode } from '../../payment/mapAdyenResultCode'
import { createPbsError } from '../../types/errors'
import { countryCodeFromLocale } from '../../constants/locales'
import type { AdyenClientSession, PaymentStatus, PbsDropinError } from '../../types'
import { debugLog } from '../../utils/debugLog'
import {
	buildGooglePayConfiguration,
	readGooglePayConfigurationFromCheckout,
} from './buildGooglePayConfiguration'

export interface MountAdyenDropinParams {
	container: HTMLElement
	session: AdyenClientSession
	locale: string
	messages: PbsMessages
	onPaymentCompleted?: (result: { status: PaymentStatus }) => void
	onError?: (error: PbsDropinError) => void
	/** When set, completes a redirect return instead of mounting the Drop-in. */
	redirect?: { sessionId: string; redirectResult: string } | null
}

export interface MountAdyenDropinHandle {
	unmount: () => void
}

function emitPaymentResult(
	resultCode: string,
	messages: PbsMessages,
	onPaymentCompleted?: (result: { status: PaymentStatus }) => void,
	onError?: (error: PbsDropinError) => void,
	onDisplay?: (kind: 'success' | 'error', text: string) => void
): void {
	const status = mapAdyenResultCode(resultCode)
	if (status) {
		onDisplay?.('success', messages.paymentCompleted(status))
		onPaymentCompleted?.({ status })
		return
	}
	const error = createPbsError('PAYMENT_ERROR', messages.paymentError)
	onDisplay?.('error', error.message)
	onError?.(error)
}

export async function mountAdyenDropin(
	params: MountAdyenDropinParams,
	onDisplay?: (kind: 'success' | 'error', text: string) => void
): Promise<MountAdyenDropinHandle> {
	const { container, session, locale, messages, onPaymentCompleted, onError, redirect } = params
	const countryCode = countryCodeFromLocale(locale)

	let dropin: Dropin | null = null
	let cancelled = false

	const unmount = () => {
		cancelled = true
		dropin?.unmount?.()
		dropin = null
		container.replaceChildren()
	}

	try {
		if (redirect) {
			debugLog('Completing Adyen redirect return', { sessionId: redirect.sessionId })
			const checkout = await AdyenCheckout({
				session: { id: redirect.sessionId },
				clientKey: session.clientKey,
				environment: session.environment,
				locale,
				countryCode,
				onPaymentCompleted: (result: PaymentCompletedData) => {
					emitPaymentResult(
						result.resultCode,
						messages,
						onPaymentCompleted,
						onError,
						onDisplay
					)
				},
				onPaymentFailed: (result: PaymentFailedData) => {
					emitPaymentResult(
						result.resultCode,
						messages,
						onPaymentCompleted,
						onError,
						onDisplay
					)
				},
				onError: (error: Error) => {
					debugLog('Adyen redirect error', { message: error.message })
					const pbsError = createPbsError('PAYMENT_ERROR', error.message || messages.paymentError)
					onDisplay?.('error', pbsError.message)
					onError?.(pbsError)
				},
			} satisfies CoreConfiguration)

			if (cancelled) {
				return { unmount }
			}

			await checkout.submitDetails({ details: { redirectResult: redirect.redirectResult } })
			return { unmount }
		}

		debugLog('Mounting Adyen drop-in', {
			sessionId: session.id,
			environment: session.environment,
			hasGooglePay: Boolean(session.googlePay),
			locale,
			countryCode,
		})

		const checkout = await AdyenCheckout({
			session: {
				id: session.id,
				sessionData: session.sessionData,
			},
			clientKey: session.clientKey,
			environment: session.environment,
			locale,
			countryCode,
			onPaymentCompleted: (result: PaymentCompletedData) => {
				emitPaymentResult(result.resultCode, messages, onPaymentCompleted, onError, onDisplay)
			},
			onPaymentFailed: (result: PaymentFailedData) => {
				emitPaymentResult(result.resultCode, messages, onPaymentCompleted, onError, onDisplay)
			},
			onError: (error: Error) => {
				debugLog('Adyen drop-in error', { message: error.message })
				const pbsError = createPbsError('PAYMENT_ERROR', error.message || messages.paymentError)
				onDisplay?.('error', pbsError.message)
				onError?.(pbsError)
			},
		} satisfies CoreConfiguration)

		if (cancelled) {
			return { unmount }
		}

		const dropinConfiguration: DropinConfiguration = {
			showPayButton: true,
			disableFinalAnimation: false,
			showStoredPaymentMethods: true,
			showPaymentMethods: true,
			paymentMethodsConfiguration: {
				card: {
					hasHolderName: true,
					holderNameRequired: true,
				},
			},
		}

		if (session.googlePay) {
			const sessionConfig = readGooglePayConfigurationFromCheckout(checkout)
			const googlePayConfiguration = buildGooglePayConfiguration(sessionConfig, session.googlePay)
			dropinConfiguration.paymentMethodsConfiguration = {
				...dropinConfiguration.paymentMethodsConfiguration,
				googlepay: {
					// Adyen typings require gatewayMerchantId; it comes from the session merge when present.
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

		const widget = document.createElement('div')
		widget.className = 'pbs-dropin__widget'
		widget.dataset.testid = 'pbs-adyen-dropin'
		container.appendChild(widget)

		dropin = new Dropin(checkout, dropinConfiguration).mount(widget)
		return { unmount }
	} catch (error: unknown) {
		const message =
			error instanceof Error && error.message.length > 0
				? error.message
				: messages.adyenMountFailed
		debugLog('Adyen drop-in mount failed', { message })

		const isSdkMissing =
			error instanceof Error &&
			(/Failed to fetch dynamically imported module/i.test(error.message) ||
				/Cannot find module '@adyen\/adyen-web/i.test(error.message))

		const pbsError = createPbsError(
			isSdkMissing ? 'SDK_NOT_INSTALLED' : 'MOUNT_FAILED',
			isSdkMissing ? messages.sdkNotInstalled : message
		)
		onDisplay?.('error', pbsError.message)
		onError?.(pbsError)
		return { unmount }
	}
}
