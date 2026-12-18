import { createApp, h, ref } from 'vue'
import { PbsDropin } from 'pbs-dropin/vue'
import 'pbs-dropin/styles'
import fixture from '../session-fixture.json'

const session = ref(fixture)
const status = ref('fixture')

async function loadSandbox() {
	try {
		const res = await fetch(`/sandbox-session.json?t=${Date.now()}`)
		if (!res.ok) {
			status.value = 'sandbox missing (using fixture)'
			return
		}
		const data = await res.json()
		if (!data.clientSession) {
			status.value = 'sandbox without clientSession'
			return
		}
		session.value = {
			clientSession:
				typeof data.clientSession === 'string'
					? data.clientSession
					: JSON.stringify(data.clientSession),
			pspProvider: data.pspProvider ?? 'adyen',
		}
		status.value = 'sandbox session loaded'
	} catch (error) {
		status.value = error instanceof Error ? error.message : 'load failed'
	}
}

createApp({
	setup() {
		return () =>
			h('main', { style: { padding: '24px', maxWidth: '640px' } }, [
				h('h1', 'pbs-dropin Vue consumer'),
				h('p', `Session: ${status.value}`),
				h(
					'button',
					{
						type: 'button',
						style: { marginBottom: '16px' },
						onClick: () => void loadSandbox(),
					},
					'Load sandbox session'
				),
				h(PbsDropin, {
					session: session.value,
					locale: 'fr-FR',
					onPaymentCompleted: () => {},
					onError: () => {},
				}),
			])
	},
}).mount('#root')
