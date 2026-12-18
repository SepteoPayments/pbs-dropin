import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PbsDropin as RootPbsDropin } from '../../src/index'
import { PbsDropin as ReactPathPbsDropin } from '../../src/react'
import { dropinTestProps } from '../helpers/dropinProps'

vi.mock('@adyen/adyen-web', async () => {
	class DropinMock {
		mount = vi.fn().mockReturnThis()
		unmount = vi.fn()
	}
	return (await import('../helpers/adyenSdkMock')).adyenModule({
		AdyenCheckout: vi.fn().mockResolvedValue({
			paymentMethodsResponse: {
				find: vi.fn().mockReturnValue({
					configuration: { gatewayMerchantId: 'Septeo' },
				}),
			},
			submitDetails: vi.fn().mockResolvedValue(undefined),
		}),
		Dropin: DropinMock,
	})
})

vi.mock('@adyen/adyen-web/styles/adyen.css', () => ({}))

describe('React package entries', () => {
	it('root entry and pbs-dropin/react both render the drop-in shell', async () => {
		const { unmount: unmountRoot } = render(<RootPbsDropin {...dropinTestProps()} />)
		await waitFor(() => {
			expect(screen.getByTestId('pbs-dropin')).toBeInTheDocument()
		})
		unmountRoot()

		render(<ReactPathPbsDropin {...dropinTestProps()} />)
		await waitFor(() => {
			expect(screen.getByTestId('pbs-dropin')).toBeInTheDocument()
		})
	})
})
