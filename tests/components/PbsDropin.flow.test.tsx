import { render, screen, waitFor } from '@testing-library/react'
import { AdyenCheckout } from '@adyen/adyen-web/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PbsDropin } from '../../src/components/PbsDropin'
import { dropinTestProps } from '../helpers/dropinProps'

const createSessionMock = vi.fn()

vi.mock('../../src/api/createSession', () => ({
	createSession: (...args: unknown[]) => createSessionMock(...args),
}))

vi.mock('@adyen/adyen-web/auto', () => {
	class DropinMock {
		mount = vi.fn().mockReturnThis()
		unmount = vi.fn()
	}
	return {
		AdyenCheckout: vi.fn().mockResolvedValue({}),
		Dropin: DropinMock,
	}
})

vi.mock('@adyen/adyen-web/styles/adyen.css', () => ({}))

describe('PbsDropin session flow', () => {
	beforeEach(() => {
		createSessionMock.mockReset()
		createSessionMock.mockResolvedValue({
			sessionRequestId: 'req',
			status: 'CREATED',
			publicSessionId: 'pub',
			sessionId: 'sid',
			clientSession: { id: 'cs-1', sessionData: 'session-data' },
			expiresAt: '2030-01-01T00:00:00Z',
		})
		vi.mocked(AdyenCheckout).mockClear()
	})

	it('does not POST a second time until the key changes again', async () => {
		const { rerender } = render(<PbsDropin {...dropinTestProps({ createSessionKey: 1 })} />)
		await waitFor(() => {
			expect(createSessionMock).toHaveBeenCalledTimes(1)
		})
		expect(await screen.findByTestId('pbs-adyen-dropin')).toBeInTheDocument()

		rerender(<PbsDropin {...dropinTestProps({ createSessionKey: 1, amount: '25' })} />)
		await waitFor(() => {
			expect(createSessionMock).toHaveBeenCalledTimes(1)
		})

		rerender(<PbsDropin {...dropinTestProps({ createSessionKey: 2, amount: '25' })} />)
		await waitFor(() => {
			expect(createSessionMock).toHaveBeenCalledTimes(2)
		})
	})
})
