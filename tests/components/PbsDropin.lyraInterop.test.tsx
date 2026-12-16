import { render, screen, waitFor } from '@testing-library/react'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { PbsDropin } from '../../src/components/PbsDropin'
import { simulateLyraThemeLoad } from '../helpers/lyraSdkMock'

vi.mock('@lyracom/embedded-form-glue', async () => {
	const sdk = await import('../helpers/lyraSdkMock')
	return { default: { __esModule: true, default: sdk.KRGlueMock } }
})

describe('PbsDropin with the Lyra package seen through the CommonJS interop of a bundler', () => {
	let stopTheme: () => void
	beforeAll(() => {
		stopTheme = simulateLyraThemeLoad()
	})
	afterAll(() => stopTheme())
	it('finds KRGlue under default.default', async () => {
		const clientSession = JSON.stringify({ endpoint: 'https://static.lyra.com', publicKey: 'k', formToken: 't' })
		render(<PbsDropin session={{ pspProvider: 'lyra', clientSession }} />)
		await waitFor(() => expect(screen.getByTestId('lyra-card-form')).toBeInTheDocument())
	})
})
