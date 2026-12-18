import {
	defineComponent,
	getCurrentInstance,
	h,
	nextTick,
	onBeforeUnmount,
	onMounted,
	ref,
	watch,
	type PropType,
	type VNode,
} from 'vue'
import { DEFAULT_LOCALE } from '../constants/defaults'
import { toMessage, type PbsBanner } from '../core/banner'
import { runPbsDropin, type RunPbsDropinHandle } from '../core/runPbsDropin'
import { getPbsMessages, type PbsMessagesOverride } from '../i18n/messages'
import type {
	PbsAppearance,
	PbsDropinBaseProps,
	PbsDropinError,
	PbsMessage,
	PbsPaymentResult,
	PbsSessionProp,
} from '../types'
import { packageStyle } from '../utils/appearanceStyle'

export type PbsDropinVueProps = PbsDropinBaseProps

export const PbsDropin = defineComponent({
	name: 'PbsDropin',
	props: {
		session: { type: Object as PropType<PbsSessionProp>, required: true },
		locale: { type: String, default: undefined },
		className: { type: String, default: undefined },
		onPaymentCompleted: {
			type: Function as PropType<(result: PbsPaymentResult) => void>,
			default: undefined,
		},
		onPaymentFailed: {
			type: Function as PropType<(result: PbsPaymentResult) => void>,
			default: undefined,
		},
		onError: { type: Function as PropType<(error: PbsDropinError) => void>, default: undefined },
		onReady: { type: Function as PropType<() => void>, default: undefined },
		messages: { type: Object as PropType<PbsMessagesOverride>, default: undefined },
		appearance: { type: Object as PropType<PbsAppearance>, default: undefined },
		showMessages: { type: Boolean, default: undefined },
		messagesPosition: { type: String as PropType<'top' | 'bottom'>, default: undefined },
		onMessage: {
			type: Function as PropType<(message: PbsMessage | null) => void>,
			default: undefined,
		},
		debug: { type: Boolean, default: undefined },
	},
	setup(props, { slots }) {
		const instance = getCurrentInstance()
		const mountEl = ref<HTMLDivElement | null>(null)
		const bannerEl = ref<HTMLDivElement | null>(null)
		const banner = ref<PbsBanner | null>(null)
		const loading = ref(true)
		const attempt = ref(0)
		let handle: RunPbsDropinHandle | null = null
		let notified = false
		let runId = 0

		const locale = () => props.locale?.trim() || DEFAULT_LOCALE
		const messages = () => getPbsMessages(locale(), props.messages)
		const showMessages = () => props.showMessages !== false
		const retry = () => {
			attempt.value += 1
		}

		const stop = () => {
			handle?.destroy()
			handle = null
		}

		const resolveMountEl = (): HTMLDivElement | null => {
			const root = instance?.vnode.el
			if (!(root instanceof HTMLElement)) {
				return null
			}
			const node = root.querySelector('[data-testid="pbs-dropin-mount"]')
			return node instanceof HTMLDivElement ? node : null
		}

		const start = () => {
			const container = resolveMountEl() ?? mountEl.value
			if (!container) {
				return
			}
			mountEl.value = container
			stop()
			const currentRun = ++runId
			handle = runPbsDropin({
				container,
				session: props.session,
				locale: locale(),
				appearance: props.appearance,
				debug: Boolean(props.debug),
				callbacks: {
					getMessagesOverride: () => props.messages,
					onReady: () => {
						if (currentRun === runId) {
							props.onReady?.()
						}
					},
					onError: error => {
						if (currentRun === runId) {
							props.onError?.(error)
						}
					},
					onPaymentCompleted: result => {
						if (currentRun === runId) {
							props.onPaymentCompleted?.(result)
						}
					},
					onPaymentFailed: result => {
						if (currentRun === runId) {
							props.onPaymentFailed?.(result)
						}
					},
					onBanner: next => {
						if (currentRun === runId) {
							banner.value = next
						}
					},
					onLoading: next => {
						if (currentRun === runId) {
							loading.value = next
						}
					},
				},
			})
		}

		watch(
			banner,
			next => {
				if (next?.final) {
					const root = instance?.vnode.el
					if (root instanceof HTMLElement) {
						const el = root.querySelector('.pbs-dropin__banner, .pbs-dropin__message')
						if (el instanceof HTMLElement) {
							bannerEl.value = el as HTMLDivElement
							el.focus()
						}
					}
				}
				if (!next && !notified) {
					return
				}
				notified = Boolean(next)
				props.onMessage?.(next ? toMessage(next, retry) : null)
			},
			{ flush: 'post' }
		)

		onMounted(async () => {
			await nextTick()
			start()
		})

		watch(
			() =>
				[
					props.session.clientSession,
					props.session.pspProvider,
					props.locale,
					props.debug,
					attempt.value,
					JSON.stringify(props.appearance ?? {}),
				] as const,
			async () => {
				await nextTick()
				start()
			}
		)

		onBeforeUnmount(() => {
			stop()
		})

		return (): VNode => {
			const rootClass = ['pbs-dropin', props.className].filter(Boolean).join(' ')
			const ui = messages()
			const current = banner.value
			const publicMessage = current ? toMessage(current, retry) : null
			const position = props.messagesPosition === 'bottom' ? 'bottom' : 'top'
			const slotMessage =
				showMessages() && current && publicMessage
					? slots.message
						? h(
								'div',
								{
									class: 'pbs-dropin__message',
									tabindex: current.final ? -1 : undefined,
									role: current.kind === 'error' ? 'alert' : 'status',
									'aria-live': current.kind === 'error' ? 'assertive' : 'polite',
								},
								slots.message({ message: publicMessage })
							)
						: h(
								'div',
								{
									class: `pbs-dropin__banner pbs-dropin__banner--${current.kind}`,
									tabindex: current.final ? -1 : undefined,
									role: current.kind === 'error' ? 'alert' : 'status',
									'aria-live': current.kind === 'error' ? 'assertive' : 'polite',
								},
								[
									h('span', current.text),
									publicMessage.retry
										? h(
												'button',
												{
													type: 'button',
													class: 'pbs-dropin__retry',
													onClick: publicMessage.retry,
												},
												ui.retry
											)
										: null,
								]
							)
					: null

			const loadingNode = h(
				'div',
				{
					class: 'pbs-dropin__loading',
					role: 'status',
					'aria-live': 'polite',
					style: loading.value && !current ? undefined : { display: 'none' },
				},
				ui.loading
			)

			const mountNode = h('div', {
				class: 'pbs-dropin__mount pbs-dropin__adyen',
				'data-testid': 'pbs-dropin-mount',
			})

			return h(
				'div',
				{
					class: rootClass,
					style: packageStyle(props.appearance?.variables),
					'data-testid': 'pbs-dropin',
				},
				[
					h(
						'div',
						{
							class: 'pbs-dropin__shell',
							'data-testid': 'pbs-dropin-shell',
							'aria-busy': loading.value,
						},
						[
							h(
								'div',
								{ key: 'pbs-messages-top' },
								position === 'top' ? slotMessage ?? undefined : undefined
							),
							loadingNode,
							mountNode,
							h(
								'div',
								{ key: 'pbs-messages-bottom' },
								position === 'bottom' ? slotMessage ?? undefined : undefined
							),
						]
					),
				]
			)
		}
	},
})
