type SubmitHandler = (response: { clientAnswer?: { orderStatus?: string; transactions?: { uuid: string }[] } }) => unknown
type ErrorHandler = (error: { errorCode: string; errorMessage: string }) => void

// Lyra simulé : garde la configuration et les callbacks, rend un formulaire visible dans le DOM.
export const lyraSdk = {
	loadArgs: [] as unknown[][],
	configs: [] as Record<string, unknown>[],
	submit: null as SubmitHandler | null,
	error: null as ErrorHandler | null,
	removed: 0,
	reset() {
		this.loadArgs = []
		this.configs = []
		this.submit = null
		this.error = null
		this.removed = 0
	},
}

const KR = {
	async setFormConfig(config: Record<string, unknown>) {
		lyraSdk.configs.push(config)
		return { KR }
	},
	async onSubmit(callback: SubmitHandler) {
		lyraSdk.submit = callback
		return { KR }
	},
	async onError(callback: ErrorHandler) {
		lyraSdk.error = callback
		return { KR }
	},
	async renderElements(target: HTMLElement) {
		const node = document.createElement('div')
		node.dataset.testid = 'lyra-card-form'
		target.appendChild(node)
		return { KR, result: { formId: 'F1' } }
	},
	async removeForms() {
		lyraSdk.removed += 1
		document.querySelectorAll('[data-testid="lyra-card-form"]').forEach(node => node.remove())
		return { KR }
	},
}

export const KRGlueMock = {
	async loadLibrary(...args: unknown[]) {
		lyraSdk.loadArgs.push(args)
		return { KR }
	},
}

/**
 * @return fonction qui arrête la simulation
 */
// Simule le chargement des fichiers du thème Lyra, que jsdom ne télécharge pas.
export function simulateLyraThemeLoad(): () => void {
	const observer = new MutationObserver(records => {
		records.forEach(record =>
			record.addedNodes.forEach(node => {
				if (node instanceof HTMLElement && node.dataset.pbsLyraTheme) {
					queueMicrotask(() => node.dispatchEvent(new Event('load')))
				}
			})
		)
	})
	observer.observe(document.head, { childList: true })
	return () => observer.disconnect()
}
