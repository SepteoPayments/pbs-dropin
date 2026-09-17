import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { PbsDropin } from '../src/index'
import { DEFAULT_API_BASE_URL } from '../src/constants/defaults'

const rootElement = document.getElementById('root')
if (!rootElement) {
	throw new Error('Root element #root is missing')
}

function Playground() {
	const [accessToken, setAccessToken] = useState('')
	const [publicStoreId, setPublicStoreId] = useState('')
	const [returnUrl, setReturnUrl] = useState('https://exemple.fr/retour')
	const [adyenClientKey, setAdyenClientKey] = useState('')
	const [createSessionKey, setCreateSessionKey] = useState(0)

	return (
		<main style={{ padding: '24px' }}>
			<h1>pbs-dropin playground</h1>
			<p>Collez un access_token Postman, renseignez publicStoreId, puis incrémentez createSessionKey.</p>
			<label>
				Jeton d’accès
				<textarea value={accessToken} onChange={event => setAccessToken(event.target.value)} />
			</label>
			<label>
				Identifiant de boutique
				<input value={publicStoreId} onChange={event => setPublicStoreId(event.target.value)} />
			</label>
			<label>
				URL de retour
				<input value={returnUrl} onChange={event => setReturnUrl(event.target.value)} />
			</label>
			<label>
				Clé client Adyen
				<input value={adyenClientKey} onChange={event => setAdyenClientKey(event.target.value)} />
			</label>
			<button type='button' onClick={() => setCreateSessionKey(key => key + 1)}>
				Créer la session
			</button>
			<button type='button' onClick={() => setCreateSessionKey(0)}>
				Vider
			</button>
			<PbsDropin
				createSessionKey={createSessionKey}
				accessToken={accessToken}
				publicStoreId={publicStoreId}
				returnUrl={returnUrl}
				apiBaseUrl={DEFAULT_API_BASE_URL}
				adyenClientKey={adyenClientKey || 'test'}
				amount='10'
				currency='EUR'
				reference='test-session-001'
				shopperCountryCode='FR'
				captureMode='IMMEDIATE'
				captureDelayHours=''
				preAuth={false}
				moto={false}
				tokenizationEnabled={false}
				shopperReference=''
				recurringModel='CARD_ON_FILE'
				consentMode='ASK_FOR_CONSENT'
				locale='fr-FR'
			/>
		</main>
	)
}

createRoot(rootElement).render(
	<StrictMode>
		<Playground />
	</StrictMode>
)
