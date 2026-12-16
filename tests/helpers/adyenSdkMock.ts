import { vi } from 'vitest'

type AdyenConfig = {
	onPaymentCompleted?: (result: unknown) => void
	onPaymentFailed?: (result?: unknown) => void
	onError?: (error: Error) => void
	[key: string]: unknown
}

type Deferred = { resolve: () => void; reject: (error: unknown) => void }

// État partagé du SDK Adyen simulé : configurations reçues, montages, résolutions manuelles.
export const adyenSdk = {
	configs: [] as AdyenConfig[],
	mounted: [] as HTMLElement[],
	unmounted: 0,
	submitDetails: vi.fn().mockResolvedValue(undefined),
	manual: false,
	pending: [] as Deferred[],
	failWith: null as Error | null,
	paymentMethods: [] as { type: string; brands?: string[] }[],
	methodsAtMount: [] as string[][],
	unbundled: [] as string[],
	dropinConfigs: [] as Record<string, unknown>[],
	reset() {
		this.configs = []
		this.mounted = []
		this.unmounted = 0
		this.submitDetails.mockClear()
		this.manual = false
		this.pending = []
		this.failWith = null
		this.paymentMethods = [
			{ type: 'scheme', brands: ['mc', 'visa'] },
			{ type: 'googlepay', brands: ['mc', 'visa'] },
		]
		this.methodsAtMount = []
		this.unbundled = []
		this.dropinConfigs = []
	},
	lastConfig(): AdyenConfig {
		const config = this.configs[this.configs.length - 1]
		if (!config) {
			throw new Error('AdyenCheckout was never called')
		}
		return config
	},
}

function checkoutInstance() {
	return {
		paymentMethodsResponse: {
			paymentMethods: [...adyenSdk.paymentMethods],
			find: () => ({ configuration: { gatewayMerchantId: 'Septeo' } }),
		},
		submitDetails: adyenSdk.submitDetails,
		getComponent: (type: string) => (adyenSdk.unbundled.includes(type) ? undefined : class {}),
	}
}

export async function adyenCheckoutMock(config: AdyenConfig) {
	adyenSdk.configs.push(config)
	if (adyenSdk.failWith) {
		const error = adyenSdk.failWith
		config.onError?.(error)
		throw error
	}
	if (adyenSdk.manual) {
		await new Promise<void>((resolve, reject) => adyenSdk.pending.push({ resolve, reject }))
	}
	return checkoutInstance()
}

export class DropinMock {
	private element: HTMLElement | null = null
	private readonly methods: string[]

	private readonly onReady: (() => void) | undefined

	constructor(
		checkout: { paymentMethodsResponse?: { paymentMethods?: { type: string }[] } },
		config?: { onReady?: () => void }
	) {
		adyenSdk.dropinConfigs.push({ ...config })
		this.methods = (checkout.paymentMethodsResponse?.paymentMethods ?? []).map(method => method.type)
		this.onReady = config?.onReady
	}

	mount(target: HTMLElement) {
		const element = document.createElement('div')
		element.className = 'adyen-checkout__dropin'
		element.dataset.testid = 'adyen-dropin-form'
		target.appendChild(element)
		this.element = element
		adyenSdk.mounted.push(element)
		adyenSdk.methodsAtMount.push(this.methods)
		queueMicrotask(() => this.onReady?.())
		return this
	}

	unmount() {
		this.element?.remove()
		this.element = null
		adyenSdk.unmounted += 1
	}
}

// noms des composants Adyen importés par le paquet
const ADYEN_COMPONENT_NAMES = [
	'AmazonPay', 'ANCV', 'ApplePay', 'Bancontact', 'BcmcMobile', 'Blik', 'Card', 'EPS', 'Giftcard', 'GooglePay',
	'Klarna', 'MBWay', 'MealVoucherFR', 'Multibanco', 'OnlineBankingPL', 'PayByBank', 'PayPal', 'Riverty',
	'SepaDirectDebit', 'Swish', 'Trustly', 'Twint', 'Vipps', 'WeChat',
]

// Module @adyen/adyen-web simulé : checkout, Drop-in et composants sans comportement.
export function adyenModule(overrides: Record<string, unknown> = {}) {
	const components = Object.fromEntries(
		ADYEN_COMPONENT_NAMES.map(name => [name, class { static type = name.toLowerCase() }])
	)
	return { ...components, AdyenCheckout: adyenCheckoutMock, Dropin: DropinMock, ...overrides }
}
