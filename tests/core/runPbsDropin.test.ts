import { AdyenCheckout } from '@adyen/adyen-web'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { runPbsDropin } from '../../src/core/runPbsDropin'
import { adyenClientSessionJson } from '../helpers/dropinProps'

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

describe('runPbsDropin', () => {
	beforeEach(() => {
		vi.mocked(AdyenCheckout).mockClear()
		mountMock.mockClear()
		window.history.replaceState({}, '', '/')
	})

	it('mounts Adyen into the container', async () => {
		const container = document.createElement('div')
		document.body.appendChild(container)
		runPbsDropin({
			container,
			session: { clientSession: adyenClientSessionJson(), pspProvider: 'adyen' },
			locale: 'fr-FR',
			callbacks: {
				onBanner: () => {},
				onLoading: () => {},
			},
		})
		await vi.waitFor(() => {
			expect(AdyenCheckout).toHaveBeenCalled()
		})
		expect(mountMock).toHaveBeenCalled()
		container.remove()
	})
})
