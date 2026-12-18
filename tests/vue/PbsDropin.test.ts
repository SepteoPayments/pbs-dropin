import { AdyenCheckout } from '@adyen/adyen-web'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { PbsDropin } from '../../src/vue/PbsDropin'
import type { PbsMessage } from '../../src/types'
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

describe('PbsDropin (Vue)', () => {
	beforeEach(() => {
		vi.mocked(AdyenCheckout).mockClear()
		mountMock.mockClear()
		unmountMock.mockClear()
		submitDetailsMock.mockClear()
		window.history.replaceState({}, '', '/')
	})

	it('mounts Adyen for a valid adyen session', async () => {
		const props = dropinTestProps()
		mount(PbsDropin, {
			attachTo: document.body,
			props: {
				session: props.session,
				locale: props.locale,
			},
		})
		await vi.waitFor(() => {
			expect(AdyenCheckout).toHaveBeenCalledWith(
				expect.objectContaining({
					clientKey: 'test_client_key',
					environment: 'test',
					session: { id: 'CS1', sessionData: 'Ab02data' },
				})
			)
		})
	})

	it('reports UNKNOWN_PSP for an unsupported provider', async () => {
		const onError = vi.fn()
		const wrapper = mount(PbsDropin, {
			props: {
				session: { clientSession: adyenClientSessionJson(), pspProvider: 'paypal' },
				onError,
			},
		})
		await flushPromises()
		expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'UNKNOWN_PSP' }))
		expect(AdyenCheckout).not.toHaveBeenCalled()
		expect(wrapper.find('[role="alert"]').exists()).toBe(true)
	})

	it('reports INVALID_SESSION when clientSession is not JSON', async () => {
		const onError = vi.fn()
		mount(PbsDropin, {
			props: {
				session: { clientSession: '{', pspProvider: 'adyen' },
				onError,
			},
		})
		await flushPromises()
		expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'INVALID_SESSION' }))
		expect(AdyenCheckout).not.toHaveBeenCalled()
	})

	it('renders a custom message slot when provided', async () => {
		const onError = vi.fn()
		const wrapper = mount(PbsDropin, {
			props: {
				session: { clientSession: adyenClientSessionJson(), pspProvider: 'paypal' },
				onError,
			},
			slots: {
				message: (slotProps: PbsMessage) =>
					h('span', { class: 'custom-slot' }, slotProps.text),
			},
		})
		await flushPromises()
		const custom = wrapper.find('.custom-slot')
		expect(custom.exists()).toBe(true)
		expect(custom.text().length).toBeGreaterThan(0)
		expect(wrapper.find('.pbs-dropin__message').exists()).toBe(true)
	})
})
