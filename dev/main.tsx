import { StrictMode, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { PbsDropin } from '../src/index'

const rootElement = document.getElementById('root')
if (!rootElement) {
	throw new Error('Root element #root is missing')
}

const SAMPLE_SESSION = JSON.stringify(
	{
		id: 'CS_PLAYGROUND',
		sessionData: 'replace-with-sessionData',
		clientKey: 'test_…',
		environment: 'test',
	},
	null,
	2
)

type SandboxSessionFile = {
	pspProvider?: string
	clientSession?: unknown
}

function Playground() {
	const [clientSession, setClientSession] = useState(SAMPLE_SESSION)
	const [pspProvider, setPspProvider] = useState('adyen')
	const [mounted, setMounted] = useState(false)
	const [loadMessage, setLoadMessage] = useState<string | null>(null)

	const session = useMemo(
		() => ({
			clientSession: clientSession.trim(),
			pspProvider: pspProvider.trim(),
		}),
		[clientSession, pspProvider]
	)

	async function loadSandboxFile() {
		setLoadMessage(null)
		setMounted(false)
		try {
			const res = await fetch(`/dev/sandbox-session.json?t=${Date.now()}`)
			if (!res.ok) {
				setLoadMessage(
					'Fichier manquant. Lance: node scripts/fetch-sandbox-session.mjs'
				)
				return
			}
			const data = (await res.json()) as SandboxSessionFile
			if (!data.clientSession) {
				setLoadMessage('sandbox-session.json sans clientSession')
				return
			}
			setClientSession(JSON.stringify(data.clientSession, null, 2))
			if (typeof data.pspProvider === 'string' && data.pspProvider.trim() !== '') {
				setPspProvider(data.pspProvider)
			}
			setLoadMessage('Session sandbox chargée — clique Monter le drop-in')
		} catch (error) {
			setLoadMessage(error instanceof Error ? error.message : 'Chargement impossible')
		}
	}

	return (
		<main style={{ padding: '24px', maxWidth: 640 }}>
			<h1>pbs-dropin playground (1.0.0)</h1>
			<p>
				Collez le <code>clientSession</code> (JSON) et le <code>pspProvider</code> après{' '}
				<code>POST /sessions</code> (serveur). Ou charge le fichier généré depuis sandbox.
			</p>
			<div style={{ marginBottom: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
				<button type='button' onClick={() => void loadSandboxFile()}>
					Charger session sandbox
				</button>
				{loadMessage && <span style={{ alignSelf: 'center' }}>{loadMessage}</span>}
			</div>
			<label style={{ display: 'block', marginBottom: 12 }}>
				pspProvider
				<input
					value={pspProvider}
					onChange={event => setPspProvider(event.target.value)}
					style={{ display: 'block', width: '100%' }}
				/>
			</label>
			<label style={{ display: 'block', marginBottom: 12 }}>
				clientSession (JSON)
				<textarea
					value={clientSession}
					onChange={event => setClientSession(event.target.value)}
					rows={12}
					style={{ display: 'block', width: '100%', fontFamily: 'monospace' }}
				/>
			</label>
			<button type='button' onClick={() => setMounted(true)}>
				Monter le drop-in
			</button>
			<button type='button' onClick={() => setMounted(false)} style={{ marginLeft: 8 }}>
				Vider
			</button>
			{mounted && (
				<div style={{ marginTop: 24 }}>
					<PbsDropin
						session={session}
						locale='fr-FR'
						onPaymentCompleted={({ status }) => {
							console.info('payment completed', status)
						}}
						onError={error => {
							console.error(error.code, error.message)
						}}
					/>
				</div>
			)}
		</main>
	)
}

createRoot(rootElement).render(
	<StrictMode>
		<Playground />
	</StrictMode>
)
