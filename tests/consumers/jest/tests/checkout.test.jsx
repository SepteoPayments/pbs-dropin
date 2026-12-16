import { render } from '@testing-library/react'
import { PbsDropin } from 'pbs-dropin'
import fixture from '../session-fixture.json'

// Configuration Jest par défaut d'un intégrateur, sans réglage propre au paquet.
test('renders the drop-in shell', () => {
	const { getByTestId } = render(<PbsDropin session={fixture} locale='fr-FR' />)
	expect(getByTestId('pbs-dropin')).toBeTruthy()
})
