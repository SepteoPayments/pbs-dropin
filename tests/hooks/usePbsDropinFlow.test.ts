import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { usePbsDropinFlow } from '../../src/hooks/usePbsDropinFlow'
import { dropinTestProps } from '../helpers/dropinProps'

const createSessionMock = vi.fn()

vi.mock('../../src/api/createSession', () => ({
	createSession: (...args: unknown[]) => createSessionMock(...args),
}))

const createdSession = {
	sessionRequestId: 'req',
	status: 'CREATED',
	publicSessionId: 'pub',
	sessionId: 'sid',
	clientSession: { id: 'id', sessionData: 'data' },
	expiresAt: '2030-01-01T00:00:00Z',
}

describe('usePbsDropinFlow', () => {
	beforeEach(() => {
		createSessionMock.mockReset()
	})

	it('stays idle and does not POST when createSessionKey is 0', () => {
		const { result } = renderHook(() => usePbsDropinFlow(dropinTestProps()))
		expect(result.current.status).toBe('idle')
		expect(createSessionMock).not.toHaveBeenCalled()
	})

	it('POSTs once when createSessionKey increments', async () => {
		createSessionMock.mockResolvedValue(createdSession)
		const { result, rerender } = renderHook(
			(props: ReturnType<typeof dropinTestProps>) => usePbsDropinFlow(props),
			{ initialProps: dropinTestProps({ createSessionKey: 0 }) }
		)

		rerender(dropinTestProps({ createSessionKey: 1, accessToken: 'prop-token' }))

		await waitFor(() => {
			expect(createSessionMock).toHaveBeenCalledTimes(1)
		})
		expect(createSessionMock).toHaveBeenCalledWith(
			expect.objectContaining({ accessToken: 'prop-token' })
		)
		await waitFor(() => {
			expect(result.current.status).toBe('ready')
		})
	})

	it('does not POST again while the key stays the same', async () => {
		createSessionMock.mockResolvedValue(createdSession)
		const { rerender } = renderHook(
			(props: ReturnType<typeof dropinTestProps>) => usePbsDropinFlow(props),
			{ initialProps: dropinTestProps({ createSessionKey: 1 }) }
		)

		await waitFor(() => {
			expect(createSessionMock).toHaveBeenCalledTimes(1)
		})

		rerender(dropinTestProps({ createSessionKey: 1, amount: '20' }))
		await act(async () => {
			await Promise.resolve()
		})
		expect(createSessionMock).toHaveBeenCalledTimes(1)
	})

	it('exposes API errors without a session', async () => {
		createSessionMock.mockRejectedValue(new Error('boom'))
		const { result } = renderHook(() =>
			usePbsDropinFlow(dropinTestProps({ createSessionKey: 1 }))
		)

		await waitFor(() => {
			expect(result.current.status).toBe('error')
		})
		expect(result.current.submitError).toBe('boom')
		expect(result.current.session).toBeNull()
	})

	it('uses publicStoreId and returnUrl from the current props', async () => {
		createSessionMock.mockResolvedValue(createdSession)
		renderHook(() =>
			usePbsDropinFlow(
				dropinTestProps({
					createSessionKey: 1,
					publicStoreId: 'store-prop',
					returnUrl: 'https://app.example/return',
				})
			)
		)

		await waitFor(() => {
			expect(createSessionMock).toHaveBeenCalledWith(
				expect.objectContaining({
					body: expect.objectContaining({
						publicStoreId: 'store-prop',
						returnUrl: 'https://app.example/return',
					}),
				})
			)
		})
	})

	it('resets to idle when the key goes back to 0', async () => {
		createSessionMock.mockResolvedValue(createdSession)
		const onSessionCancelled = vi.fn()
		const { result, rerender } = renderHook(
			(props: ReturnType<typeof dropinTestProps>) => usePbsDropinFlow(props),
			{
				initialProps: dropinTestProps({
					createSessionKey: 1,
					onSessionCancelled,
				}),
			}
		)

		await waitFor(() => {
			expect(result.current.status).toBe('ready')
		})

		rerender(dropinTestProps({ createSessionKey: 0, onSessionCancelled }))
		expect(result.current.status).toBe('idle')
		expect(result.current.session).toBeNull()
		expect(onSessionCancelled).toHaveBeenCalledTimes(1)
	})
})
