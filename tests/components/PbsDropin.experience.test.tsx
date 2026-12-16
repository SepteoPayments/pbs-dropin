import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PbsDropin } from '../../src/components/PbsDropin'
import { adyenSdk } from '../helpers/adyenSdkMock'
import { dropinTestProps } from '../helpers/dropinProps'

vi.mock('@adyen/adyen-web', async () => (await import('../helpers/adyenSdkMock')).adyenModule())
vi.mock('@adyen/adyen-web/styles/adyen.css', () => ({}))

async function mounted() {
	await waitFor(() => expect(screen.getAllByTestId('adyen-dropin-form')).toHaveLength(1))
}

describe('PbsDropin experience for the shopper', () => {
	beforeEach(() => {
		adyenSdk.reset()
		window.history.replaceState({}, '', '/')
	})
	afterEach(() => vi.restoreAllMocks())

	it('shows an accessible loading state until the form is ready, then calls onReady once', async () => {
		adyenSdk.manual = true
		const onReady = vi.fn()
		render(<PbsDropin {...dropinTestProps({ onReady })} />)

		expect(screen.getByRole('status')).toHaveTextContent('Chargement du paiement…')
		expect(screen.getByTestId('pbs-dropin-shell')).toHaveAttribute('aria-busy', 'true')

		await waitFor(() => expect(adyenSdk.pending).toHaveLength(1))
		await act(async () => adyenSdk.pending[0]?.resolve())
		await waitFor(() => expect(onReady).toHaveBeenCalledTimes(1))
		expect(screen.getByTestId('pbs-dropin-shell')).toHaveAttribute('aria-busy', 'false')
		expect(screen.queryByText('Chargement du paiement…')).not.toBeInTheDocument()
	})

	it.each([
		['Authorised', 'Paiement accepté.', false],
		['Pending', 'Paiement en cours de traitement.', false],
		['Refused', 'Paiement refusé.', true],
		['Cancelled', 'Paiement annulé.', true],
	])('translates the %s banner, gives it the focus and offers a retry only when it makes sense', async (resultCode, text, retry) => {
		const onPaymentCompleted = vi.fn()
		const onPaymentFailed = vi.fn()
		render(<PbsDropin {...dropinTestProps({ onPaymentCompleted, onPaymentFailed })} />)
		await mounted()
		act(() => adyenSdk.lastConfig().onPaymentCompleted?.({ resultCode }))
		expect(screen.getByText(text)).toBeInTheDocument()
		expect(screen.queryByRole('button', { name: 'Réessayer' }) !== null).toBe(retry)
		expect(document.activeElement).toBe(screen.getByText(text).closest('.pbs-dropin__banner'))
		expect(onPaymentCompleted).toHaveBeenCalledTimes(1)
		// refus et annulation : onPaymentFailed en plus, jamais pour un succès
		expect(onPaymentFailed).toHaveBeenCalledTimes(retry ? 1 : 0)
		if (retry) {
			expect(onPaymentFailed).toHaveBeenCalledWith(onPaymentCompleted.mock.calls[0]?.[0])
		}
	})

	it('does not move the focus for an error shown before any payment', async () => {
		adyenSdk.failWith = new Error('network down')
		render(<PbsDropin {...dropinTestProps()} />)
		await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
		expect(document.activeElement).toBe(document.body)
	})

	it('mounts a new form with the same session when the shopper retries after a refusal', async () => {
		render(<PbsDropin {...dropinTestProps()} />)
		await mounted()
		act(() => adyenSdk.lastConfig().onPaymentFailed?.({ resultCode: 'Refused' }))

		fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))

		await waitFor(() => expect(adyenSdk.configs).toHaveLength(2))
		await mounted()
		expect(adyenSdk.configs[1]?.session).toEqual(adyenSdk.configs[0]?.session)
		expect(screen.queryByRole('alert')).not.toBeInTheDocument()
	})

	it('waits for the remaining amount after a partial payment', async () => {
		const onPaymentCompleted = vi.fn()
		render(<PbsDropin {...dropinTestProps({ onPaymentCompleted })} />)
		await mounted()
		act(() => adyenSdk.lastConfig().onPaymentCompleted?.({ resultCode: 'PartiallyAuthorised' }))
		expect(onPaymentCompleted).not.toHaveBeenCalled()
		expect(screen.queryByText(/Paiement/)).not.toBeInTheDocument()
	})

	it.each([
		['de-DE', 'Zahlung abgelehnt.'],
		['it-IT', 'Pagamento rifiutato.'],
		['nl-NL', 'Betaling geweigerd.'],
		['pt-PT', 'Pagamento recusado.'],
		['ja-JP', 'Payment declined.'],
	])('speaks %s', async (locale, text) => {
		render(<PbsDropin {...dropinTestProps({ locale })} />)
		await mounted()
		act(() => adyenSdk.lastConfig().onPaymentFailed?.({ resultCode: 'Refused' }))
		expect(screen.getByText(text)).toBeInTheDocument()
	})

	describe('banner settings', () => {
		it('hides the banners with showMessages false and still calls back', async () => {
			const onPaymentCompleted = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onPaymentCompleted, showMessages: false })} />)
			await mounted()
			act(() => adyenSdk.lastConfig().onPaymentFailed?.({ resultCode: 'Refused' }))

			expect(onPaymentCompleted).toHaveBeenCalledWith(expect.objectContaining({ status: 'REFUSED' }))
			expect(screen.queryByRole('alert')).toBeNull()
			expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull()
		})

		it('places the banner under the form with messagesPosition bottom', async () => {
			render(<PbsDropin {...dropinTestProps({ messagesPosition: 'bottom' })} />)
			await mounted()
			act(() => adyenSdk.lastConfig().onPaymentFailed?.({ resultCode: 'Refused' }))

			const banner = screen.getByRole('alert')
			const mount = screen.getByTestId('pbs-dropin-mount')
			expect(mount.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
		})

		it('renders the integrator banner with the message and a working retry', async () => {
			render(
				<PbsDropin
					{...dropinTestProps({
						renderMessage: message => (
							<p>
								{message.status}: {message.text}
								{message.retry && <button onClick={message.retry}>Encore</button>}
							</p>
						),
					})}
				/>
			)
			await mounted()
			act(() => adyenSdk.lastConfig().onPaymentFailed?.({ resultCode: 'Refused' }))

			const banner = screen.getByRole('alert')
			expect(banner).toHaveTextContent('REFUSED: Paiement refusé')
			expect(banner).not.toHaveClass('pbs-dropin__banner')
			expect(document.activeElement).toBe(banner)
			fireEvent.click(screen.getByRole('button', { name: 'Encore' }))
			await waitFor(() => expect(adyenSdk.configs).toHaveLength(2))
		})

		it('gives the message to onMessage, then null after a retry', async () => {
			const onMessage = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onMessage, showMessages: false })} />)
			await mounted()
			expect(onMessage).not.toHaveBeenCalled()
			act(() => adyenSdk.lastConfig().onPaymentFailed?.({ resultCode: 'Refused' }))

			await waitFor(() => expect(onMessage).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error', status: 'REFUSED' })))
			act(() => onMessage.mock.calls[0]?.[0].retry())
			await waitFor(() => expect(onMessage).toHaveBeenLastCalledWith(null))
			await waitFor(() => expect(adyenSdk.configs).toHaveLength(2))
		})
	})

	it('uses the texts given by the integrator', async () => {
		render(
			<PbsDropin
				{...dropinTestProps({ messages: { retry: 'Nouvelle tentative', status: { REFUSED: 'Carte refusée par votre banque.' } } })}
			/>
		)
		await mounted()
		act(() => adyenSdk.lastConfig().onPaymentFailed?.({ resultCode: 'Refused' }))
		expect(screen.getByText('Carte refusée par votre banque.')).toBeInTheDocument()
		expect(screen.getByRole('button', { name: 'Nouvelle tentative' })).toBeInTheDocument()
	})

	it('gives the pay button text to Adyen only when the integrator replaces it', async () => {
		const { unmount } = render(<PbsDropin {...dropinTestProps()} />)
		await mounted()
		expect(adyenSdk.lastConfig().translations).toBeUndefined()
		unmount()

		render(
			<PbsDropin
				{...dropinTestProps({
					messages: { payButton: 'Régler' },
					appearance: { adyen: { translations: { 'en-GB': { payButton: 'Settle' } } } },
				})}
			/>
		)
		await mounted()
		expect(adyenSdk.lastConfig().translations).toEqual({
			'en-GB': { payButton: 'Settle' },
			'fr-FR': { payButton: 'Régler' },
		})
	})

	it('writes nothing in the console unless debug is set', async () => {
		const consoleDebug = vi.spyOn(console, 'debug').mockImplementation(() => undefined)
		const { unmount } = render(<PbsDropin {...dropinTestProps()} />)
		await mounted()
		expect(consoleDebug).not.toHaveBeenCalled()
		unmount()

		render(<PbsDropin {...dropinTestProps({ debug: true })} />)
		await mounted()
		expect(consoleDebug).toHaveBeenCalledWith('[PbsDropin] Mounting Adyen drop-in', expect.anything())
	})
})
