import { render, waitFor } from '@testing-library/react'
import { PbsDropin } from 'pbs-dropin'
import fixture from '../session-fixture.json'

// Montage complet avec le réglage CSS du README : le module Adyen se charge, quelle que soit la suite.
test('loads the Adyen module when the form mounts', async () => {
	const onReady = jest.fn()
	const onError = jest.fn()
	render(<PbsDropin session={fixture} locale='fr-FR' onReady={onReady} onError={onError} />)
	await waitFor(() => expect(onReady.mock.calls.length + onError.mock.calls.length).toBeGreaterThan(0), { timeout: 5000 })
	expect(onError).not.toHaveBeenCalledWith(expect.objectContaining({ code: 'SDK_NOT_INSTALLED' }))
})
