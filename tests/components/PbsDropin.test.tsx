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

describe('PbsDropin', () => {
	beforeEach(() => {
		createSessionMock.mockReset()
		vi.mocked(AdyenCheckout).mockClear()
	})

	it('renders an empty shell while idle', () => {
		render(<PbsDropin {...dropinTestProps()} />)
		expect(screen.getByTestId('pbs-dropin-shell')).toBeInTheDocument()
		expect(screen.queryByTestId('pbs-adyen-dropin')).not.toBeInTheDocument()
		expect(screen.queryByRole('button', { name: /créer la session/i })).not.toBeInTheDocument()
		expect(createSessionMock).not.toHaveBeenCalled()
	})

	it('POSTs then mounts Adyen when createSessionKey increments', async () => {
		createSessionMock.mockResolvedValue({
			sessionRequestId: 'req',
			status: 'CREATED',
			publicSessionId: 'pub',
			sessionId: 'sid',
			clientSession: { id: 'cs-1', sessionData: 'session-data' },
			expiresAt: '2030-01-01T00:00:00Z',
		})

		const { rerender } = render(<PbsDropin {...dropinTestProps({ createSessionKey: 0 })} />)
		rerender(<PbsDropin {...dropinTestProps({ createSessionKey: 1 })} />)

		expect(await screen.findByTestId('pbs-adyen-dropin')).toBeInTheDocument()
		await waitFor(() => {
			expect(AdyenCheckout).toHaveBeenCalledWith(
				expect.objectContaining({ locale: 'fr-FR', countryCode: 'FR' })
			)
		})
		expect(createSessionMock).toHaveBeenCalledTimes(1)
	})

	it('shows an error in the shell without Adyen when the POST fails', async () => {
		createSessionMock.mockRejectedValue(new Error('boom'))
		render(<PbsDropin {...dropinTestProps({ createSessionKey: 1 })} />)
		expect(await screen.findByRole('alert')).toHaveTextContent('boom')
		expect(screen.queryByTestId('pbs-adyen-dropin')).not.toBeInTheDocument()
	})
})
