import { createRoot } from 'react-dom/client'
import { PbsDropin } from 'pbs-dropin'
import 'pbs-dropin/styles'
import fixture from '../session-fixture.json'

createRoot(document.getElementById('root')).render(
	<PbsDropin session={fixture} locale='fr-FR' onPaymentCompleted={() => {}} onError={() => {}} />
)
