import { act, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PbsDropin } from '../../src/components/PbsDropin'
import { adyenSdk } from '../helpers/adyenSdkMock'
import { adyenClientSessionJson, dropinTestProps } from '../helpers/dropinProps'

vi.mock('@adyen/adyen-web', async () => (await import('../helpers/adyenSdkMock')).adyenModule())
vi.mock('@adyen/adyen-web/styles/adyen.css', () => ({}))

async function mounted() {
	await waitFor(() => expect(adyenSdk.configs.length).toBeGreaterThan(0))
	await waitFor(() => expect(screen.queryAllByTestId('adyen-dropin-form').length).toBeGreaterThan(0))
}

describe('PbsDropin seen from an integrator', () => {
	beforeEach(() => {
		adyenSdk.reset()
		window.history.replaceState({}, '', '/')
	})

	describe('payment outcome', () => {
		it('reports an authorised payment as AUTHORISED with a success banner', async () => {
			const onPaymentCompleted = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onPaymentCompleted })} />)
			await mounted()

			act(() => adyenSdk.lastConfig().onPaymentCompleted?.({ resultCode: 'Authorised' }))

			expect(onPaymentCompleted).toHaveBeenCalledWith({
				status: 'AUTHORISED',
				pspProvider: 'adyen',
				pspResultCode: 'Authorised',
				sessionId: 'CS1',
			})
			expect(screen.getByRole('status')).toBeInTheDocument()
		})

		it.each([
			['Refused', 'REFUSED'],
			['Cancelled', 'CANCELLED'],
		])('reports a %s payment as %s without any success banner', async (resultCode, status) => {
			const onPaymentCompleted = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onPaymentCompleted })} />)
			await mounted()

			act(() => adyenSdk.lastConfig().onPaymentFailed?.({ resultCode }))

			expect(onPaymentCompleted).toHaveBeenCalledWith(expect.objectContaining({ status }))
			expect(document.querySelector('.pbs-dropin__banner--success')).toBeNull()
			expect(screen.getByRole('alert')).toBeInTheDocument()
		})

		it('reports a network failure once, without crashing', async () => {
			const onError = vi.fn()
			const onPaymentCompleted = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onError, onPaymentCompleted })} />)
			await mounted()

			act(() => {
				const config = adyenSdk.lastConfig()
				config.onError?.(new Error('Error when making /payments call'))
				config.onPaymentFailed?.(undefined)
			})

			expect(onError).toHaveBeenCalledTimes(1)
			expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'PAYMENT_ERROR' }))
			expect(onPaymentCompleted).not.toHaveBeenCalled()
			expect(screen.queryByText(/payments call/)).toBeNull()
		})

		it('reports a closed wallet sheet as CANCELLED, without banner, and keeps the form', async () => {
			const onError = vi.fn()
			const onPaymentCompleted = vi.fn()
			const onPaymentFailed = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onError, onPaymentCompleted, onPaymentFailed })} />)
			await mounted()

			const cancel = Object.assign(new Error('User closed the payment sheet'), { name: 'CANCEL' })
			act(() => adyenSdk.lastConfig().onError?.(cancel))

			expect(onError).not.toHaveBeenCalled()
			expect(screen.queryByRole('alert')).toBeNull()
			expect(screen.queryByRole('status')).toBeNull()
			const cancelled = expect.objectContaining({ status: 'CANCELLED', pspResultCode: 'CANCEL' })
			expect(onPaymentCompleted).toHaveBeenCalledWith(cancelled)
			expect(onPaymentFailed).toHaveBeenCalledWith(cancelled)
			expect(screen.getByTestId('adyen-dropin-form')).toBeInTheDocument()
		})
	})

	describe('mounting', () => {
		it('shows exactly one form under StrictMode', async () => {
			adyenSdk.manual = true
			render(
				<StrictMode>
					<PbsDropin {...dropinTestProps()} />
				</StrictMode>
			)
			await waitFor(() => expect(adyenSdk.pending.length).toBeGreaterThan(0))

			await act(async () => {
				adyenSdk.pending.slice().reverse().forEach(deferred => deferred.resolve())
				await Promise.resolve()
			})

			await waitFor(() => expect(screen.getAllByTestId('adyen-dropin-form')).toHaveLength(1))
		})

		it('keeps only the new session form when the session changes while the first setup is still running', async () => {
			adyenSdk.manual = true
			const first = dropinTestProps()
			const { rerender } = render(<PbsDropin {...first} />)
			await waitFor(() => expect(adyenSdk.pending.length).toBe(1))

			rerender(
				<PbsDropin
					{...first}
					session={{ ...first.session, clientSession: adyenClientSessionJson({ id: 'CS2' }) }}
				/>
			)
			await waitFor(() => expect(adyenSdk.pending.length).toBe(2))

			await act(async () => {
				adyenSdk.pending[1]?.resolve()
				await Promise.resolve()
			})
			await act(async () => {
				adyenSdk.pending[0]?.resolve()
				await Promise.resolve()
			})

			await waitFor(() => expect(screen.getAllByTestId('adyen-dropin-form')).toHaveLength(1))
			await new Promise(resolve => setTimeout(resolve, 20))
			expect(screen.getAllByTestId('adyen-dropin-form')).toHaveLength(1)
			expect(adyenSdk.configs[1]?.session).toEqual({ id: 'CS2', sessionData: 'Ab02data' })
		})

		it('hides Google Pay and reports a configuration error when none of its brands is a Google Pay network', async () => {
			adyenSdk.paymentMethods = [
				{ type: 'scheme', brands: ['mc', 'visa'] },
				{ type: 'googlepay', brands: ['cartebancaire'] },
			]
			const onError = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onError })} />)
			await mounted()

			expect(adyenSdk.methodsAtMount[0]).toEqual(['scheme'])
			expect(onError).toHaveBeenCalledTimes(1)
			expect(onError).toHaveBeenCalledWith(
				expect.objectContaining({
					code: 'CONFIGURATION_ERROR',
					cause: 'googlepay brands: cartebancaire',
					retryable: false,
				})
			)
			expect(screen.queryByRole('alert')).not.toBeInTheDocument()
		})

		it('applies the appearance to the Drop-in without letting the integrator replace its callbacks', async () => {
			const onSubmit = vi.fn()
			render(
				<PbsDropin
					{...dropinTestProps({
						appearance: {
							variables: { colorPrimary: '#7c3aed', fontFamily: 'Georgia, serif' },
							adyen: {
								translations: { 'fr-FR': { payButton: 'Régler' } },
								dropin: { openFirstPaymentMethod: false },
								paymentMethodsConfiguration: { card: { hasHolderName: false, onSubmit } as never },
							},
						},
					})}
				/>
			)
			await mounted()
			const widget = screen.getByTestId('pbs-adyen-dropin')
			expect(widget.style.getPropertyValue('--adyen-sdk-color-background-inverse-primary')).toBe('#7c3aed')
			expect(widget.style.fontFamily).toBe('Georgia, serif')
			expect(widget.dataset.pbsTokens).toBe('colorPrimary fontFamily')
			expect(adyenSdk.lastConfig().translations).toEqual({ 'fr-FR': { payButton: 'Régler' } })
			const dropin = adyenSdk.dropinConfigs[0] as { openFirstPaymentMethod?: boolean; paymentMethodsConfiguration: { card: Record<string, unknown> } }
			expect(dropin.openFirstPaymentMethod).toBe(false)
			expect(dropin.paymentMethodsConfiguration.card).toMatchObject({
				hasHolderName: false,
				styles: { base: { fontFamily: 'Georgia, serif' } },
			})
			expect(dropin.paymentMethodsConfiguration.card.onSubmit).toBeUndefined()
		})

		it('keeps the same Drop-in when the page re-renders with an equal appearance object', async () => {
			const props = dropinTestProps()
			const { rerender } = render(<PbsDropin {...props} appearance={{ variables: { colorPrimary: '#7c3aed' } }} />)
			await mounted()
			rerender(<PbsDropin {...props} appearance={{ variables: { colorPrimary: '#7c3aed' } }} />)
			rerender(<PbsDropin {...props} appearance={{ variables: { colorPrimary: '#7c3aed' } }} />)
			await new Promise(resolve => setTimeout(resolve, 20))
			expect(adyenSdk.configs).toHaveLength(1)
			expect(screen.getByTestId('pbs-dropin').style.getPropertyValue('--pbs-color-primary')).toBe('#7c3aed')
		})

		it('registers only the bundled Adyen payment method components', async () => {
			render(<PbsDropin {...dropinTestProps()} />)
			await mounted()
			const components = adyenSdk.dropinConfigs[0]?.paymentMethodComponents as { type: string }[]
			expect(components.map(component => component.type)).toEqual(
				expect.arrayContaining(['card', 'sepadirectdebit', 'googlepay', 'applepay', 'ancv', 'klarna', 'paybybank'])
			)
		})

		it('reports a payment method of the session that is not bundled, without blocking the others', async () => {
			adyenSdk.paymentMethods = [{ type: 'scheme' }, { type: 'alipay' }]
			adyenSdk.unbundled = ['alipay']
			const onError = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onError })} />)
			await mounted()
			await waitFor(() => expect(onError).toHaveBeenCalledTimes(1))
			expect(onError).toHaveBeenCalledWith(
				expect.objectContaining({ code: 'CONFIGURATION_ERROR', cause: 'adyen payment methods not bundled: alipay' })
			)
			expect(screen.queryByRole('alert')).not.toBeInTheDocument()
		})

		it('keeps Google Pay when it has a usable brand', async () => {
			const onError = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onError })} />)
			await mounted()
			expect(adyenSdk.methodsAtMount[0]).toEqual(['scheme', 'googlepay'])
			expect(onError).not.toHaveBeenCalled()
		})

		it('leaves the country to the session', async () => {
			render(<PbsDropin {...dropinTestProps({ locale: 'en-US' })} />)
			await mounted()

			expect(adyenSdk.lastConfig()).not.toHaveProperty('countryCode')
		})

		it.each([
			['14_0422', 'The provided session identifier or data is invalid.'],
			['14_0423', 'The session has expired.'],
		])('reports a session error %s once as SESSION_EXPIRED', async (errorCode, message) => {
			adyenSdk.failWith = Object.assign(new Error(message), {
				cause: { status: 422, errorCode, errorType: 'validation' },
			})
			const onError = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onError })} />)

			await waitFor(() => expect(onError).toHaveBeenCalled())
			await new Promise(resolve => setTimeout(resolve, 20))
			expect(onError).toHaveBeenCalledTimes(1)
			expect(onError).toHaveBeenCalledWith(
				expect.objectContaining({
					code: 'SESSION_EXPIRED',
					cause: `${errorCode} ${message}`,
					retryable: true,
				})
			)
			expect(screen.getByRole('alert')).toHaveTextContent('La session de paiement a expiré')
		})

		it('reports any other setup failure once as MOUNT_FAILED', async () => {
			adyenSdk.failWith = new Error('Failed to fetch')
			const onError = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onError })} />)
			await waitFor(() => expect(onError).toHaveBeenCalledTimes(1))
			expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'MOUNT_FAILED', cause: 'Failed to fetch' }))
		})
	})

	describe('redirect return', () => {
		it('submits the redirect result once and removes it from the URL', async () => {
			window.history.replaceState({}, '', '/retour?sessionId=CS1&redirectResult=abc&order=42')
			render(
				<StrictMode>
					<PbsDropin {...dropinTestProps()} />
				</StrictMode>
			)

			await waitFor(() => expect(adyenSdk.submitDetails).toHaveBeenCalled())
			await new Promise(resolve => setTimeout(resolve, 20))
			expect(adyenSdk.submitDetails).toHaveBeenCalledTimes(1)
			expect(window.location.search).toContain('redirectResult=abc')
			act(() => adyenSdk.lastConfig().onPaymentCompleted?.({ resultCode: 'Authorised' }))
			await waitFor(() => expect(window.location.search).toBe('?order=42'))
		})

		it('keeps the redirect result when the component remounts before Adyen answers', async () => {
			window.history.replaceState({}, '', '/retour?sessionId=CS1&redirectResult=remount&order=42')
			const onPaymentCompleted = vi.fn()
			const { rerender } = render(<PbsDropin {...dropinTestProps({ onPaymentCompleted, locale: 'fr-FR' })} />)
			await waitFor(() => expect(adyenSdk.submitDetails).toHaveBeenCalledTimes(1))
			const firstConfig = adyenSdk.lastConfig()
			rerender(<PbsDropin {...dropinTestProps({ onPaymentCompleted, locale: 'en-GB' })} />)
			await new Promise(resolve => setTimeout(resolve, 20))
			act(() => firstConfig.onPaymentCompleted?.({ resultCode: 'Authorised' }))

			await waitFor(() => expect(onPaymentCompleted).toHaveBeenCalledWith(expect.objectContaining({ status: 'AUTHORISED' })))
			expect(onPaymentCompleted).toHaveBeenCalledTimes(1)
			expect(adyenSdk.submitDetails).toHaveBeenCalledTimes(1)
			expect(adyenSdk.mounted).toHaveLength(0)
			expect(window.location.search).toBe('?order=42')
		})

		it('ignores a redirect result of another session and shows the form', async () => {
			window.history.replaceState({}, '', '/retour?sessionId=CS_OTHER&redirectResult=old&order=42')
			const onPaymentCompleted = vi.fn()
			render(<PbsDropin {...dropinTestProps({ onPaymentCompleted })} />)
			await mounted()
			expect(adyenSdk.submitDetails).not.toHaveBeenCalled()
			expect(onPaymentCompleted).not.toHaveBeenCalled()
			expect(window.location.search).toBe('?order=42')
		})
	})

	describe('back-office simulator usage (front-application, session and locale only)', () => {
		it('mounts with only session and locale and no callbacks', async () => {
			render(<PbsDropin session={dropinTestProps().session} locale='fr-FR' />)
			await mounted()

			expect(adyenSdk.lastConfig()).toMatchObject({
				clientKey: 'test_client_key',
				environment: 'test',
				locale: 'fr-FR',
			})
		})
	})
})
