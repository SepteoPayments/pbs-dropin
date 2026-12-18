import { createRoot } from 'react-dom/client'
import { PbsDropin as PbsDropinRoot } from 'pbs-dropin'
import { PbsDropin as PbsDropinReact } from 'pbs-dropin/react'
import 'pbs-dropin/styles'
import fixture from '../session-fixture.json'

// Root and ./react must both resolve for React integrators (1.2.0).
if (PbsDropinRoot !== PbsDropinReact) {
	throw new Error('pbs-dropin and pbs-dropin/react must export the same PbsDropin')
}

createRoot(document.getElementById('root')).render(
	<PbsDropinRoot session={fixture} locale='fr-FR' onPaymentCompleted={() => {}} onError={() => {}} />
)
