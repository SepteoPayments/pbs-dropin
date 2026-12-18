import { DEFAULT_LOCALE } from '../constants/defaults'
import { getPbsMessages, type PbsMessagesOverride } from '../i18n/messages'
import { resolveProvider } from '../providers/registry'
import type { PaymentOutcome, ProviderMount } from '../providers/types'
import { createPbsError } from '../types/errors'
import type {
	PbsAppearance,
	PbsDropinError,
	PbsPaymentResult,
	PbsSessionProp,
	PspProvider,
} from '../types'
import { createDebugLog } from '../utils/debugLog'
import { displayedError, RETRY_ERRORS, RETRY_STATUSES, type PbsBanner } from './banner'

export type RunPbsDropinCallbacks = {
	getMessagesOverride?: () => PbsMessagesOverride | undefined
	onReady?: () => void
	onError?: (error: PbsDropinError) => void
	onPaymentCompleted?: (result: PbsPaymentResult) => void
	onPaymentFailed?: (result: PbsPaymentResult) => void
	onBanner: (banner: PbsBanner | null) => void
	onLoading: (loading: boolean) => void
}

export type RunPbsDropinParams = {
	container: HTMLElement
	session: PbsSessionProp
	locale?: string
	appearance?: PbsAppearance
	debug?: boolean
	callbacks: RunPbsDropinCallbacks
}

export type RunPbsDropinHandle = {
	destroy: () => void
}

/**
 * Shared mount orchestration (provider resolve, load, report). Framework adapters own UI state.
 */
export function runPbsDropin(params: RunPbsDropinParams): RunPbsDropinHandle {
	const locale = params.locale?.trim() || DEFAULT_LOCALE
	const debug = Boolean(params.debug)
	const appearanceKey = JSON.stringify(params.appearance ?? {})
	const appearance = JSON.parse(appearanceKey) as PbsAppearance
	const log = createDebugLog(debug)
	const controller = new AbortController()
	let unmount: (() => void) | null = null
	const pspProvider = params.session.pspProvider?.trim().toLowerCase() ?? ''
	const currentMessages = () =>
		getPbsMessages(locale, params.callbacks.getMessagesOverride?.())

	params.callbacks.onBanner(null)
	params.callbacks.onLoading(true)

	let finished = false
	const report = (outcome: PaymentOutcome) => {
		if (controller.signal.aborted) {
			return
		}
		if (outcome.type === 'error' && finished) {
			log('Error after the final outcome ignored', { code: outcome.code })
			return
		}
		if (outcome.type === 'ready') {
			params.callbacks.onLoading(false)
			params.callbacks.onReady?.()
			return
		}
		if (outcome.type === 'error') {
			const text = displayedError(outcome.code, currentMessages())
			if (text) {
				params.callbacks.onLoading(false)
				params.callbacks.onBanner({
					kind: 'error',
					text,
					retry: RETRY_ERRORS.has(outcome.code),
					final: false,
					code: outcome.code,
				})
			}
			params.callbacks.onError?.(createPbsError(outcome.code, outcome.detail, outcome.cause))
			return
		}
		const succeeded = outcome.status === 'AUTHORISED' || outcome.status === 'PENDING'
		if (!outcome.quiet) {
			finished = true
			params.callbacks.onLoading(false)
			params.callbacks.onBanner({
				kind: succeeded ? 'success' : 'error',
				text: currentMessages().status[outcome.status],
				retry: RETRY_STATUSES.has(outcome.status),
				final: true,
				status: outcome.status,
			})
		}
		const result: PbsPaymentResult = {
			status: outcome.status,
			pspProvider: pspProvider as PspProvider,
			pspResultCode: outcome.pspResultCode,
			...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
		}
		params.callbacks.onPaymentCompleted?.(result)
		if (!succeeded) {
			params.callbacks.onPaymentFailed?.(result)
		}
	}

	const provider = resolveProvider(pspProvider)
	if (!provider) {
		log('Unknown PSP', { pspProvider: params.session.pspProvider })
		report({
			type: 'error',
			code: 'UNKNOWN_PSP',
			detail: `Unsupported pspProvider: ${params.session.pspProvider}`,
		})
		return {
			destroy: () => {
				controller.abort()
			},
		}
	}

	const prepared = provider(params.session.clientSession)
	if (!prepared.ok) {
		log('Invalid clientSession', { detail: prepared.error.message })
		report({ type: 'error', code: prepared.error.code, detail: prepared.error.message })
		return {
			destroy: () => {
				controller.abort()
			},
		}
	}

	void (async () => {
		let mount: ProviderMount
		try {
			mount = await prepared.load()
		} catch (error: unknown) {
			const detail = error instanceof Error ? error.message : 'PSP module could not be loaded'
			report({ type: 'error', code: 'SDK_NOT_INSTALLED', detail })
			return
		}
		if (controller.signal.aborted) {
			return
		}
		let providerUnmount: () => void
		try {
			providerUnmount = await mount({
				container: params.container,
				locale,
				payLabel: currentMessages().payButton,
				payLabelCustom: Boolean(params.callbacks.getMessagesOverride?.()?.payButton),
				appearance,
				signal: controller.signal,
				report,
				log,
			})
		} catch (error: unknown) {
			const detail = error instanceof Error ? error.message : 'PSP component could not be mounted'
			report({ type: 'error', code: 'MOUNT_FAILED', detail })
			return
		}
		if (controller.signal.aborted) {
			providerUnmount()
			return
		}
		unmount = providerUnmount
	})()

	return {
		destroy: () => {
			controller.abort()
			unmount?.()
			unmount = null
		},
	}
}
