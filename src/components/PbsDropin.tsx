import { useEffect, useRef, useState } from 'react'
import { DEFAULT_LOCALE } from '../constants/defaults'
import { getPbsMessages, type PbsMessages } from '../i18n/messages'
import { resolveProvider } from '../providers/registry'
import type { PaymentOutcome, ProviderMount } from '../providers/types'
import { createPbsError } from '../types/errors'
import type { PaymentStatus, PbsAppearance, PbsDropinProps, PbsErrorCode, PbsMessage, PspProvider } from '../types'
import { packageStyle } from '../utils/appearanceStyle'
import { createDebugLog } from '../utils/debugLog'

type Banner = {
	kind: 'success' | 'error'
	text: string
	retry: boolean
	final: boolean
	status?: PaymentStatus
	code?: PbsErrorCode
}

const RETRY_ERRORS: ReadonlySet<PbsErrorCode> = new Set(['MOUNT_FAILED', 'PAYMENT_ERROR'])
const RETRY_STATUSES: ReadonlySet<PaymentStatus> = new Set(['REFUSED', 'CANCELLED'])

/**
 * @param banner bandeau courant
 * @param retry relance du formulaire sur la même session
 * @return le message public remis à l'intégrateur
 */
// Traduit le bandeau interne en message public, avec la relance quand elle a un sens.
function toMessage(banner: Banner, retry: () => void): PbsMessage {
	return {
		kind: banner.kind,
		text: banner.text,
		...(banner.status && { status: banner.status }),
		...(banner.code && { code: banner.code }),
		...(banner.retry && { retry }),
	}
}

/**
 * @param code code d'erreur du paquet
 * @param messages textes de la langue affichée
 * @return le texte montré au client final, sans détail technique, ou null quand le client peut continuer
 */
// Choisit le texte affiché au client pour un code d'erreur.
function displayedError(code: PbsErrorCode, messages: PbsMessages): string | null {
	switch (code) {
		case 'CONFIGURATION_ERROR':
			return null
		case 'INVALID_SESSION':
			return messages.invalidSession
		case 'SESSION_EXPIRED':
			return messages.sessionExpired
		case 'UNKNOWN_PSP':
			return messages.unknownPsp
		case 'SDK_NOT_INSTALLED':
			return messages.sdkNotInstalled
		case 'MOUNT_FAILED':
			return messages.mountFailed
		case 'PAYMENT_ERROR':
			return messages.paymentError
	}
}

/**
 * @param props session reçue du serveur de l'intégrateur, locale, textes, apparence, callbacks et débogage
 * @return le conteneur du composant de paiement
 */
// Monte le composant du PSP de la session et remonte l'issue du paiement à l'intégrateur.
export function PbsDropin(props: PbsDropinProps) {
	const locale = props.locale?.trim() || DEFAULT_LOCALE
	const className = ['pbs-dropin', props.className].filter(Boolean).join(' ')
	const mountRef = useRef<HTMLDivElement | null>(null)
	const bannerRef = useRef<HTMLDivElement | null>(null)
	const callbacksRef = useRef(props)
	const [banner, setBanner] = useState<Banner | null>(null)
	const [loading, setLoading] = useState(true)
	const [attempt, setAttempt] = useState(0)

	callbacksRef.current = props
	const messages = getPbsMessages(locale, props.messages)
	const debug = Boolean(props.debug)
	// clé stable : un objet recréé à chaque rendu ne remonte pas le formulaire
	const appearanceKey = JSON.stringify(props.appearance ?? {})

	const showMessages = props.showMessages !== false
	const retry = () => setAttempt(value => value + 1)
	const message = banner && toMessage(banner, retry)

	// résultat final : le focus va sur le bandeau pour les lecteurs d'écran et le clavier
	useEffect(() => {
		if (banner?.final) {
			bannerRef.current?.focus()
		}
	}, [banner, showMessages])

	// message transmis à l'intégrateur à chaque changement, sans le null du premier rendu
	const notifiedRef = useRef(false)
	useEffect(() => {
		if (!banner && !notifiedRef.current) {
			return
		}
		notifiedRef.current = Boolean(banner)
		callbacksRef.current.onMessage?.(banner && toMessage(banner, () => setAttempt(value => value + 1)))
	}, [banner])

	useEffect(() => {
		setBanner(null)
		setLoading(true)
		const log = createDebugLog(debug)
		const controller = new AbortController()
		let unmount: (() => void) | null = null
		const pspProvider = props.session.pspProvider?.trim().toLowerCase() ?? ''
		const currentMessages = () => getPbsMessages(locale, callbacksRef.current.messages)
		// copie sans fonction : les callbacks du PSP restent ceux du paquet
		const appearance = JSON.parse(appearanceKey) as PbsAppearance

		// issue finale déjà donnée : une erreur tardive ne la remplace pas avant un nouvel essai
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
				setLoading(false)
				callbacksRef.current.onReady?.()
				return
			}
			if (outcome.type === 'error') {
				const text = displayedError(outcome.code, currentMessages())
				if (text) {
					setLoading(false)
					setBanner({ kind: 'error', text, retry: RETRY_ERRORS.has(outcome.code), final: false, code: outcome.code })
				}
				callbacksRef.current.onError?.(createPbsError(outcome.code, outcome.detail, outcome.cause))
				return
			}
			const succeeded = outcome.status === 'AUTHORISED' || outcome.status === 'PENDING'
			if (!outcome.quiet) {
				finished = true
				setLoading(false)
				setBanner({
					kind: succeeded ? 'success' : 'error',
					text: currentMessages().status[outcome.status],
					retry: RETRY_STATUSES.has(outcome.status),
					final: true,
					status: outcome.status,
				})
			}
			const result = {
				status: outcome.status,
				pspProvider: pspProvider as PspProvider,
				pspResultCode: outcome.pspResultCode,
				...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
			}
			callbacksRef.current.onPaymentCompleted?.(result)
			if (!succeeded) {
				callbacksRef.current.onPaymentFailed?.(result)
			}
		}

		const provider = resolveProvider(pspProvider)
		if (!provider) {
			log('Unknown PSP', { pspProvider: props.session.pspProvider })
			report({
				type: 'error',
				code: 'UNKNOWN_PSP',
				detail: `Unsupported pspProvider: ${props.session.pspProvider}`,
			})
			return () => controller.abort()
		}

		const prepared = provider(props.session.clientSession)
		if (!prepared.ok) {
			log('Invalid clientSession', { detail: prepared.error.message })
			report({ type: 'error', code: prepared.error.code, detail: prepared.error.message })
			return () => controller.abort()
		}

		const container = mountRef.current
		if (!container) {
			return () => controller.abort()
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
					container,
					locale,
					payLabel: currentMessages().payButton,
					payLabelCustom: Boolean(callbacksRef.current.messages?.payButton),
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

		return () => {
			controller.abort()
			unmount?.()
			unmount = null
		}
	}, [props.session.clientSession, props.session.pspProvider, locale, debug, attempt, appearanceKey])

	const messagesPosition = props.messagesPosition === 'bottom' ? 'bottom' : 'top'
	const custom = props.renderMessage
	const messageNode = showMessages && banner && message && (
		<div
			ref={bannerRef}
			tabIndex={banner.final ? -1 : undefined}
			className={custom ? 'pbs-dropin__message' : `pbs-dropin__banner pbs-dropin__banner--${banner.kind}`}
			role={banner.kind === 'error' ? 'alert' : 'status'}
			aria-live={banner.kind === 'error' ? 'assertive' : 'polite'}
		>
			{custom ? (
				custom(message)
			) : (
				<>
					<span>{banner.text}</span>
					{message.retry && (
						<button type='button' className='pbs-dropin__retry' onClick={message.retry}>
							{messages.retry}
						</button>
					)}
				</>
			)}
		</div>
	)

	return (
		<div className={className} style={packageStyle(props.appearance?.variables)} data-testid='pbs-dropin'>
			<div className='pbs-dropin__shell' data-testid='pbs-dropin-shell' aria-busy={loading}>
				{loading && !banner && (
					<div className='pbs-dropin__loading' role='status' aria-live='polite'>
						{messages.loading}
					</div>
				)}
				{messagesPosition === 'top' && messageNode}
				<div ref={mountRef} className='pbs-dropin__mount pbs-dropin__adyen' data-testid='pbs-dropin-mount' />
				{messagesPosition === 'bottom' && messageNode}
			</div>
		</div>
	)
}
