import { AdyenCheckout } from '@adyen/adyen-web'
import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PbsDropin } from '../../src/components/PbsDropin'
import { adyenClientSessionJson, dropinTestProps } from '../helpers/dropinProps'

const { mountMock, unmountMock, submitDetailsMock } = vi.hoisted(() => ({
	mountMock: vi.fn().mockReturnThis(),
	unmountMock: vi.fn(),
	submitDetailsMock: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@adyen/adyen-web', async () => {
	class DropinMock {
		mount = mountMock
		unmount = unmountMock
	}
	return (await import('../helpers/adyenSdkMock')).adyenModule({
		AdyenCheckout: vi.fn().mockResolvedValue({
			paymentMethodsResponse: {
				find: vi.fn().mockReturnValue({
					configuration: { gatewayMerchantId: 'Septeo' },
				}),
			},
			submitDetails: submitDetailsMock,
		}),
		Dropin: DropinMock,
	})
})

vi.mock('@adyen/adyen-web/styles/adyen.css', () => ({}))

describe('PbsDropin', () => {
	beforeEach(() => {
		vi.mocked(AdyenCheckout).mockClear()
		mountMock.mockClear()
		unmountMock.mockClear()
		submitDetailsMock.mockClear()
		window.history.replaceState({}, '', '/')
	})

	it('mounts Adyen for a valid adyen session', async () => {
		render(<PbsDropin {...dropinTestProps()} />)
		await waitFor(() => {
			expect(AdyenCheckout).toHaveBeenCalled()
		})
		expect(AdyenCheckout).toHaveBeenCalledWith(
			expect.objectContaining({
				clientKey: 'test_client_key',
				environment: 'test',
				session: { id: 'CS1', sessionData: 'Ab02data' },
			})
		)
		expect(screen.getByTestId('pbs-adyen-dropin')).toBeInTheDocument()
	})

	it('reports UNKNOWN_PSP for an unsupported provider', async () => {
		const onError = vi.fn()
		render(
			<PbsDropin
				{...dropinTestProps({
					session: { clientSession: adyenClientSessionJson(), pspProvider: 'paypal' },
					onError,
				})}
			/>
		)
		await waitFor(() => {
			expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'UNKNOWN_PSP' }))
		})
		expect(AdyenCheckout).not.toHaveBeenCalled()
		expect(screen.getByRole('alert')).toBeInTheDocument()
	})

	it('reports INVALID_SESSION when clientSession is not JSON', async () => {
		const onError = vi.fn()
		render(
			<PbsDropin
				{...dropinTestProps({
					session: { clientSession: '{', pspProvider: 'adyen' },
					onError,
				})}
			/>
		)
		await waitFor(() => {
			expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'INVALID_SESSION' }))
		})
		expect(AdyenCheckout).not.toHaveBeenCalled()
	})

	it('merges googlePay configuration when present on the session', async () => {
		render(
			<PbsDropin
				{...dropinTestProps({
					session: {
						pspProvider: 'adyen',
						clientSession: adyenClientSessionJson({
							googlePay: {
								merchantId: 'mid',
								merchantOrigin: 'pms.exemple.fr',
								authJwt: 'jwt',
							},
						}),
					},
				})}
			/>
		)
		await waitFor(() => {
			expect(mountMock).toHaveBeenCalled()
		})
	})

	it('completes redirect return when URL has sessionId and redirectResult', async () => {
		window.history.replaceState({}, '', '/?sessionId=CS1&redirectResult=redirect-payload')
		render(<PbsDropin {...dropinTestProps()} />)
		await waitFor(() => {
			expect(submitDetailsMock).toHaveBeenCalledWith({
				details: { redirectResult: 'redirect-payload' },
			})
		})
		expect(AdyenCheckout).toHaveBeenCalledWith(
			expect.objectContaining({
				session: { id: 'CS1' },
				clientKey: 'test_client_key',
			})
		)
	})
})
