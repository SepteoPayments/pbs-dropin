import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PbsDropin } from '../../src/components/PbsDropin'
import { stripeSdk } from '../helpers/stripeSdkMock'

vi.mock('@stripe/stripe-js', async () => {
	const sdk = await import('../helpers/stripeSdkMock')
	return { loadStripe: sdk.loadStripeMock }
})

const STRIPE_SESSION = {
	pspProvider: 'stripe',
	clientSession: JSON.stringify({
		publishableKey: 'pk_test_123',
		clientSecret: 'pi_1_secret_abc',
		returnUrl: 'https://pms.integrateur.fr/paiement/retour',
	}),
}

async function pay() {
	await waitFor(() => expect(screen.getByTestId('stripe-payment-element')).toBeInTheDocument())
	await act(async () => {
		fireEvent.click(screen.getByRole('button', { name: 'Payer' }))
	})
}

describe('PbsDropin with a Stripe session', () => {
	beforeEach(() => {
		stripeSdk.reset()
		window.history.replaceState({}, '', '/')
	})

	it('passes the appearance, fonts and layout to the Payment Element', async () => {
		render(
			<PbsDropin
				session={STRIPE_SESSION}
				appearance={{
					variables: { colorPrimary: '#7c3aed', colorBorder: '#c4b5fd' },
					stripe: {
						appearance: { theme: 'flat' },
						fonts: [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Lora' }],
						paymentElement: { layout: 'accordion' },
					},
				}}
			/>
		)
		await waitFor(() => expect(screen.getByTestId('stripe-payment-element')).toBeInTheDocument())
		expect(stripeSdk.elementsOptions[0]).toMatchObject({
			appearance: { theme: 'flat', variables: { colorPrimary: '#7c3aed' }, rules: { '.Input': { borderColor: '#c4b5fd' } } },
			fonts: [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Lora' }],
		})
		expect(stripeSdk.createOptions[0]).toEqual({ layout: 'accordion' })
	})

	it('mounts the Payment Element with the session secret and the Stripe locale', async () => {
		const onReady = vi.fn()
		render(
			<StrictMode>
				<PbsDropin session={STRIPE_SESSION} locale='fr-FR' onReady={onReady} />
			</StrictMode>
		)
		await waitFor(() => expect(screen.getAllByTestId('stripe-payment-element')).toHaveLength(1))
		expect(stripeSdk.loadArgs.slice(-1)[0]).toEqual(['pk_test_123', undefined])
		await waitFor(() => expect(onReady).toHaveBeenCalledTimes(1))
		expect(stripeSdk.elementsOptions.slice(-1)[0]).toEqual({ clientSecret: 'pi_1_secret_abc', locale: 'fr' })
	})

	it('passes the connected account and keeps the variants Stripe knows', async () => {
		const clientSession = JSON.stringify({ ...JSON.parse(STRIPE_SESSION.clientSession), stripeAccount: 'acct_9' })
		render(<PbsDropin session={{ pspProvider: 'stripe', clientSession }} locale='en-GB' />)
		await waitFor(() => expect(screen.getByTestId('stripe-payment-element')).toBeInTheDocument())
		expect(stripeSdk.loadArgs.slice(-1)[0]).toEqual(['pk_test_123', { stripeAccount: 'acct_9' }])
		expect(stripeSdk.elementsOptions.slice(-1)[0]).toMatchObject({ locale: 'en-GB' })
	})

	it.each([
		['succeeded', 'AUTHORISED', 'status'],
		['requires_capture', 'AUTHORISED', 'status'],
		['processing', 'PENDING', 'status'],
		['requires_payment_method', 'REFUSED', 'alert'],
		['canceled', 'CANCELLED', 'alert'],
	])('reports PaymentIntent %s as %s', async (stripeStatus, status, role) => {
		stripeSdk.confirmResult = { paymentIntent: { id: 'pi_1', status: stripeStatus } }
		const onPaymentCompleted = vi.fn()
		render(<PbsDropin session={STRIPE_SESSION} locale='fr-FR' onPaymentCompleted={onPaymentCompleted} />)
		await pay()
		await waitFor(() =>
			expect(onPaymentCompleted).toHaveBeenCalledWith({
				status,
				pspProvider: 'stripe',
				pspResultCode: stripeStatus,
				sessionId: 'pi_1',
			})
		)
		expect(screen.getByRole(role)).toBeInTheDocument()
		expect(stripeSdk.confirmCalls[0]).toMatchObject({
			confirmParams: { return_url: 'https://pms.integrateur.fr/paiement/retour' },
			redirect: 'if_required',
		})
	})

	it('leaves card and input errors to the Stripe form', async () => {
		stripeSdk.confirmResult = { error: { type: 'card_error', message: 'Your card was declined.' } }
		const onError = vi.fn()
		const onPaymentCompleted = vi.fn()
		render(<PbsDropin session={STRIPE_SESSION} locale='fr-FR' onError={onError} onPaymentCompleted={onPaymentCompleted} />)
		await pay()
		await waitFor(() => expect(stripeSdk.confirmCalls).toHaveLength(1))
		expect(onError).not.toHaveBeenCalled()
		expect(onPaymentCompleted).not.toHaveBeenCalled()
		expect(screen.getByRole('button', { name: 'Payer' })).not.toBeDisabled()
	})

	it('ignores an additional step closed by the shopper', async () => {
		stripeSdk.confirmResult = { paymentIntent: { id: 'pi_1', status: 'requires_action' } }
		const onError = vi.fn()
		const onPaymentCompleted = vi.fn()
		render(<PbsDropin session={STRIPE_SESSION} locale='fr-FR' onError={onError} onPaymentCompleted={onPaymentCompleted} />)
		await pay()
		await waitFor(() => expect(stripeSdk.confirmCalls).toHaveLength(1))
		await new Promise(resolve => setTimeout(resolve, 20))
		expect(onError).not.toHaveBeenCalled()
		expect(onPaymentCompleted).not.toHaveBeenCalled()
		expect(screen.queryByRole('alert')).not.toBeInTheDocument()
	})

	it('reports any other Stripe error once as PAYMENT_ERROR without showing its text', async () => {
		stripeSdk.confirmResult = { error: { type: 'api_connection_error', message: 'Network down' } }
		const onError = vi.fn()
		render(<PbsDropin session={STRIPE_SESSION} locale='fr-FR' onError={onError} />)
		await pay()
		await waitFor(() => expect(onError).toHaveBeenCalledTimes(1))
		expect(onError).toHaveBeenCalledWith(
			expect.objectContaining({ code: 'PAYMENT_ERROR', cause: 'api_connection_error Network down', retryable: true })
		)
		expect(screen.queryByText('Network down')).not.toBeInTheDocument()
	})

	it('finishes a redirect return once and keeps the integrator parameters', async () => {
		window.history.replaceState({}, '', '/retour?order=42&payment_intent=pi_1&payment_intent_client_secret=pi_1_secret_abc&redirect_status=succeeded')
		const onPaymentCompleted = vi.fn()
		render(
			<StrictMode>
				<PbsDropin session={STRIPE_SESSION} locale='fr-FR' onPaymentCompleted={onPaymentCompleted} />
			</StrictMode>
		)
		await waitFor(() => expect(onPaymentCompleted).toHaveBeenCalledWith(expect.objectContaining({ status: 'AUTHORISED' })))
		expect(stripeSdk.retrieve).toHaveBeenCalledTimes(1)
		expect(stripeSdk.retrieve).toHaveBeenCalledWith('pi_1_secret_abc')
		expect(window.location.search).toBe('?order=42')
		expect(screen.queryByTestId('stripe-payment-element')).not.toBeInTheDocument()
	})

	it('keeps the pay button disabled after a success and ignores a late error', async () => {
		const onPaymentCompleted = vi.fn()
		const onError = vi.fn()
		render(<PbsDropin session={STRIPE_SESSION} locale='fr-FR' onPaymentCompleted={onPaymentCompleted} onError={onError} />)
		await pay()
		await waitFor(() => expect(onPaymentCompleted).toHaveBeenCalledTimes(1))
		const button = screen.getByRole('button', { name: 'Payer' })
		expect(button).toBeDisabled()

		stripeSdk.confirmResult = { error: { type: 'invalid_request_error', code: 'payment_intent_unexpected_state', message: 'terminal' } } as typeof stripeSdk.confirmResult
		await act(async () => {
			fireEvent.submit(button.closest('form') as HTMLFormElement)
		})
		expect(onPaymentCompleted).toHaveBeenCalledTimes(1)
		expect(onError).not.toHaveBeenCalled()
		expect(screen.getByText('Paiement accepté.')).toBeInTheDocument()
	})

	it('ignores the redirect return of another PaymentIntent and shows the form', async () => {
		window.history.replaceState({}, '', '/retour?order=42&payment_intent=pi_old&payment_intent_client_secret=pi_old_secret_xyz&redirect_status=succeeded')
		const onPaymentCompleted = vi.fn()
		render(<PbsDropin session={STRIPE_SESSION} locale='fr-FR' onPaymentCompleted={onPaymentCompleted} />)
		await waitFor(() => expect(screen.getByTestId('stripe-payment-element')).toBeInTheDocument())
		expect(stripeSdk.retrieve).not.toHaveBeenCalled()
		expect(onPaymentCompleted).not.toHaveBeenCalled()
		expect(window.location.search).toBe('?order=42')
	})

	it('reports INVALID_SESSION when a Stripe field is missing', async () => {
		const onError = vi.fn()
		render(<PbsDropin session={{ pspProvider: 'stripe', clientSession: JSON.stringify({ publishableKey: 'pk' }) }} onError={onError} />)
		await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'INVALID_SESSION', message: 'clientSecret is missing or empty in clientSession', retryable: false })))
		expect(stripeSdk.loadArgs).toHaveLength(0)
	})

	it('reports SDK_NOT_INSTALLED when Stripe.js cannot load', async () => {
		stripeSdk.loadReturnsNull = true
		const onError = vi.fn()
		render(<PbsDropin session={STRIPE_SESSION} onError={onError} />)
		await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'SDK_NOT_INSTALLED', retryable: false })))
	})

	it('reports SESSION_EXPIRED when the PaymentIntent was already paid', async () => {
		stripeSdk.loadError = { type: 'invalid_request_error', message: 'This PaymentIntent is in a terminal state' }
		stripeSdk.retrieveResult = { paymentIntent: { id: 'pi_1', status: 'succeeded' } }
		const onError = vi.fn()
		render(<PbsDropin session={STRIPE_SESSION} locale='fr-FR' onError={onError} />)
		await waitFor(() => expect(onError).toHaveBeenCalledTimes(1))
		expect(onError).toHaveBeenCalledWith(
			expect.objectContaining({ code: 'SESSION_EXPIRED', cause: 'invalid_request_error This PaymentIntent is in a terminal state', retryable: true })
		)
		expect(screen.getByRole('alert')).toHaveTextContent('La session de paiement a expiré')
	})

	it('reports MOUNT_FAILED when the Payment Element cannot load for another reason', async () => {
		stripeSdk.loadError = { type: 'api_connection_error', message: 'offline' }
		stripeSdk.retrieveResult = { paymentIntent: { id: 'pi_1', status: 'requires_payment_method' } }
		const onError = vi.fn()
		render(<PbsDropin session={STRIPE_SESSION} onError={onError} />)
		await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'MOUNT_FAILED' })))
	})

	it('destroys the Payment Element on unmount', async () => {
		const { unmount } = render(<PbsDropin session={STRIPE_SESSION} />)
		await waitFor(() => expect(screen.getByTestId('stripe-payment-element')).toBeInTheDocument())
		unmount()
		expect(stripeSdk.destroyed).toBe(1)
	})
})
