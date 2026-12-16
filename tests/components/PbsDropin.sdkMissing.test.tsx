import { render, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PbsDropin } from '../../src/components/PbsDropin'

vi.mock('@stripe/stripe-js', () => {
	throw new Error("Cannot find package '@stripe/stripe-js'")
})

describe('PbsDropin without the PSP SDK installed', () => {
	it('reports SDK_NOT_INSTALLED once', async () => {
		const onError = vi.fn()
		const clientSession = JSON.stringify({ publishableKey: 'pk', clientSecret: 's', returnUrl: 'https://r' })
		render(<PbsDropin session={{ pspProvider: 'stripe', clientSession }} onError={onError} />)
		await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'SDK_NOT_INSTALLED' })))
		expect(onError).toHaveBeenCalledTimes(1)
	})
})
