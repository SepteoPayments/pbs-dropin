import { act, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { PbsDropin } from '../../src/components/PbsDropin'
import { lyraSdk, simulateLyraThemeLoad } from '../helpers/lyraSdkMock'

vi.mock('@lyracom/embedded-form-glue', async () => {
	const sdk = await import('../helpers/lyraSdkMock')
	return { default: sdk.KRGlueMock }
})

const LYRA_SESSION = {
	pspProvider: 'lyra',
	clientSession: JSON.stringify({
		endpoint: 'https://static.lyra.com',
		publicKey: '69876357:testpublickey_DEMO',
		formToken: 'DEMO-TOKEN',
	}),
}

async function mounted() {
	await waitFor(() => expect(screen.getAllByTestId('lyra-card-form')).toHaveLength(1))
}

describe('PbsDropin with a Lyra session', () => {
	let stopTheme: () => void
	beforeAll(() => {
		stopTheme = simulateLyraThemeLoad()
	})
	afterAll(() => stopTheme())
	beforeEach(() => lyraSdk.reset())

	it('renders one form with the session token and the locale as is', async () => {
		const onReady = vi.fn()
		render(
			<StrictMode>
				<PbsDropin session={LYRA_SESSION} locale='en-GB' onReady={onReady} />
			</StrictMode>
		)
		await mounted()
		expect(lyraSdk.loadArgs.slice(-1)[0]).toEqual(['https://static.lyra.com', '69876357:testpublickey_DEMO'])
		expect(lyraSdk.configs.slice(-1)[0]).toEqual({ formToken: 'DEMO-TOKEN', 'kr-language': 'en-GB' })
		expect(document.querySelector('.kr-smart-form')).not.toBeNull()
		await waitFor(() => expect(onReady).toHaveBeenCalledTimes(1))
		const theme = [...document.head.querySelectorAll('[data-pbs-lyra-theme]')].map(node => node.getAttribute('data-pbs-lyra-theme'))
		expect(theme).toEqual([
			'https://static.lyra.com/static/js/krypton-client/V4.0/ext/neon-reset.min.css',
			'https://static.lyra.com/static/js/krypton-client/V4.0/ext/neon.js',
		])
	})

	it('loads the theme chosen by the integrator and its texts, without changing the session token', async () => {
		render(
			<PbsDropin
				session={LYRA_SESSION}
				appearance={{
					variables: { colorPrimary: '#7c3aed' },
					lyra: { theme: 'classic', texts: { 'kr-placeholder-pan': 'Votre carte' } },
				}}
			/>
		)
		await mounted()
		expect(lyraSdk.configs.slice(-1)[0]).toEqual({
			'kr-placeholder-pan': 'Votre carte',
			formToken: 'DEMO-TOKEN',
			'kr-language': 'fr-FR',
		})
		const theme = [...document.head.querySelectorAll('[data-pbs-lyra-theme]')].map(node => node.getAttribute('data-pbs-lyra-theme'))
		expect(theme).toContain('https://static.lyra.com/static/js/krypton-client/V4.0/ext/classic.js')
		expect(screen.getByTestId('pbs-lyra-form').dataset.pbsTokens).toBe('colorPrimary')
	})

	it.each([
		['PAID', 'AUTHORISED', 'status'],
		['RUNNING', 'PENDING', 'status'],
		['UNPAID', 'REFUSED', 'alert'],
		['ABANDONED', 'CANCELLED', 'alert'],
	])('reports orderStatus %s as %s and blocks the Lyra redirect', async (orderStatus, status, role) => {
		const onPaymentCompleted = vi.fn()
		render(<PbsDropin session={LYRA_SESSION} onPaymentCompleted={onPaymentCompleted} />)
		await mounted()
		let returned: unknown
		act(() => {
			returned = lyraSdk.submit?.({ clientAnswer: { orderStatus, transactions: [{ uuid: 'tx-1' }] } })
		})
		expect(returned).toBe(false)
		expect(onPaymentCompleted).toHaveBeenCalledWith({ status, pspProvider: 'lyra', pspResultCode: orderStatus, sessionId: 'tx-1' })
		expect(screen.getByRole(role)).toBeInTheDocument()
	})

	it('reports a Lyra error as PAYMENT_ERROR with its code for the developer', async () => {
		const onError = vi.fn()
		render(<PbsDropin session={LYRA_SESSION} onError={onError} />)
		await mounted()
		act(() => lyraSdk.error?.({ errorCode: 'PSP_010', errorMessage: 'Transaction not found' }))
		expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'PAYMENT_ERROR', cause: 'PSP_010 Transaction not found' }))
		expect(screen.queryByText(/PSP_010/)).not.toBeInTheDocument()
	})

	it.each(['CLIENT_325', 'CLIENT_300', 'ACQ_001'])('leaves %s to the Lyra form', async errorCode => {
		const onError = vi.fn()
		const onPaymentCompleted = vi.fn()
		render(<PbsDropin session={LYRA_SESSION} onError={onError} onPaymentCompleted={onPaymentCompleted} />)
		await mounted()
		act(() => lyraSdk.error?.({ errorCode, errorMessage: 'shown by Lyra' }))
		expect(onError).not.toHaveBeenCalled()
		expect(onPaymentCompleted).not.toHaveBeenCalled()
		expect(screen.queryByRole('alert')).not.toBeInTheDocument()
	})

	it('reports an expired or already paid form token as SESSION_EXPIRED', async () => {
		const onError = vi.fn()
		render(<PbsDropin session={LYRA_SESSION} onError={onError} />)
		await mounted()
		act(() => lyraSdk.error?.({ errorCode: 'PSP_108', errorMessage: 'Le formulaire a expiré' }))
		expect(onError).toHaveBeenCalledWith(
			expect.objectContaining({ code: 'SESSION_EXPIRED', cause: 'PSP_108 Le formulaire a expiré', retryable: true })
		)
	})

	it('reports INVALID_SESSION when the form token is missing', async () => {
		const onError = vi.fn()
		const clientSession = JSON.stringify({ endpoint: 'https://static.lyra.com', publicKey: 'k' })
		render(<PbsDropin session={{ pspProvider: 'lyra', clientSession }} onError={onError} />)
		await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'INVALID_SESSION' })))
		expect(lyraSdk.loadArgs).toHaveLength(0)
	})

	it.each(['http://static.lyra.com', 'javascript:alert(1)', 'static.lyra.com'])(
		'refuses the endpoint %s before loading any script',
		async endpoint => {
			const onError = vi.fn()
			const clientSession = JSON.stringify({ endpoint, publicKey: 'k', formToken: 't' })
			render(<PbsDropin session={{ pspProvider: 'lyra', clientSession }} onError={onError} />)
			await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'INVALID_SESSION' })))
			expect(lyraSdk.loadArgs).toHaveLength(0)
		}
	)

	it('removes the Lyra forms on unmount', async () => {
		const { unmount } = render(<PbsDropin session={LYRA_SESSION} />)
		await mounted()
		unmount()
		expect(lyraSdk.removed).toBe(1)
	})
})
