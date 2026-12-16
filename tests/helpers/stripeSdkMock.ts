import { vi } from 'vitest'

type ConfirmResult = {
	error?: { type: string; code?: string; message?: string }
	paymentIntent?: { id: string; status: string }
}

// Stripe.js simulé : garde les appels et monte un élément visible dans le DOM.
export const stripeSdk = {
	loadArgs: [] as unknown[][],
	elementsOptions: [] as unknown[],
	createOptions: [] as unknown[],
	confirmCalls: [] as unknown[],
	destroyed: 0,
	confirmResult: { paymentIntent: { id: 'pi_1', status: 'succeeded' } } as ConfirmResult,
	retrieveResult: { paymentIntent: { id: 'pi_1', status: 'succeeded' } } as ConfirmResult,
	retrieve: vi.fn(),
	loadReturnsNull: false,
	loadError: null as { type: string; code?: string; message?: string } | null,
	reset() {
		this.loadArgs = []
		this.elementsOptions = []
		this.createOptions = []
		this.confirmCalls = []
		this.destroyed = 0
		this.confirmResult = { paymentIntent: { id: 'pi_1', status: 'succeeded' } }
		this.retrieveResult = { paymentIntent: { id: 'pi_1', status: 'succeeded' } }
		this.retrieve = vi.fn()
		this.loadReturnsNull = false
		this.loadError = null
	},
}

export async function loadStripeMock(...args: unknown[]) {
	stripeSdk.loadArgs.push(args)
	if (stripeSdk.loadReturnsNull) {
		return null
	}
	return {
		elements(options: unknown) {
			stripeSdk.elementsOptions.push(options)
			return {
				create(_type: string, options?: unknown) {
					stripeSdk.createOptions.push(options)
					let node: HTMLElement | null = null
					let onLoadError: ((event: { error: unknown }) => void) | null = null
					let onReady: (() => void) | null = null
					return {
						on(event: string, handler: (event: { error: unknown }) => void) {
							if (event === 'loaderror') {
								onLoadError = handler
							}
							if (event === 'ready') {
								onReady = handler as () => void
							}
						},
						mount(target: HTMLElement) {
							node = document.createElement('div')
							node.dataset.testid = 'stripe-payment-element'
							target.appendChild(node)
							const loadError = stripeSdk.loadError
							if (loadError) {
								queueMicrotask(() => onLoadError?.({ error: loadError }))
							} else {
								queueMicrotask(() => onReady?.())
							}
						},
						destroy() {
							stripeSdk.destroyed += 1
							node?.remove()
						},
					}
				},
			}
		},
		async confirmPayment(options: unknown) {
			stripeSdk.confirmCalls.push(options)
			return stripeSdk.confirmResult
		},
		async retrievePaymentIntent(secret: string) {
			stripeSdk.retrieve(secret)
			return stripeSdk.retrieveResult
		},
	}
}
