import { useEffect, useRef, useState } from 'react'
import { DEFAULT_LOCALE } from '../constants/defaults'
import { toMessage, type PbsBanner } from '../core/banner'
import { runPbsDropin, type RunPbsDropinHandle } from '../core/runPbsDropin'
import { getPbsMessages } from '../i18n/messages'
import { packageStyle } from '../utils/appearanceStyle'
import type { PbsDropinProps } from './props'

/**
 * @param props session reçue du serveur de l'intégrateur, locale, textes, apparence, callbacks et débogage
 * @return le conteneur du composant de paiement
 */
export function PbsDropin(props: PbsDropinProps) {
	const locale = props.locale?.trim() || DEFAULT_LOCALE
	const className = ['pbs-dropin', props.className].filter(Boolean).join(' ')
	const mountRef = useRef<HTMLDivElement | null>(null)
	const bannerRef = useRef<HTMLDivElement | null>(null)
	const handleRef = useRef<RunPbsDropinHandle | null>(null)
	const callbacksRef = useRef(props)
	const [banner, setBanner] = useState<PbsBanner | null>(null)
	const [loading, setLoading] = useState(true)
	const [attempt, setAttempt] = useState(0)

	callbacksRef.current = props
	const messages = getPbsMessages(locale, props.messages)
	const debug = Boolean(props.debug)
	const appearanceKey = JSON.stringify(props.appearance ?? {})

	const showMessages = props.showMessages !== false
	const retry = () => setAttempt(value => value + 1)
	const message = banner && toMessage(banner, retry)

	useEffect(() => {
		if (banner?.final) {
			bannerRef.current?.focus()
		}
	}, [banner, showMessages])

	const notifiedRef = useRef(false)
	useEffect(() => {
		if (!banner && !notifiedRef.current) {
			return
		}
		notifiedRef.current = Boolean(banner)
		callbacksRef.current.onMessage?.(banner && toMessage(banner, () => setAttempt(value => value + 1)))
	}, [banner])

	useEffect(() => {
		handleRef.current?.destroy()
		handleRef.current = null

		const container = mountRef.current
		if (!container) {
			return
		}

		handleRef.current = runPbsDropin({
			container,
			session: props.session,
			locale,
			appearance: props.appearance,
			debug,
			callbacks: {
				getMessagesOverride: () => callbacksRef.current.messages,
				onReady: () => callbacksRef.current.onReady?.(),
				onError: error => callbacksRef.current.onError?.(error),
				onPaymentCompleted: result => callbacksRef.current.onPaymentCompleted?.(result),
				onPaymentFailed: result => callbacksRef.current.onPaymentFailed?.(result),
				onBanner: setBanner,
				onLoading: setLoading,
			},
		})

		return () => {
			handleRef.current?.destroy()
			handleRef.current = null
		}
	}, [props.session.clientSession, props.session.pspProvider, locale, debug, attempt, appearanceKey])

	const messagesPosition = props.messagesPosition === 'bottom' ? 'bottom' : 'top'
	const custom = props.renderMessage
	const messageNode =
		showMessages && banner && message ? (
			<div
				ref={bannerRef}
				tabIndex={banner.final ? -1 : undefined}
				className={
					custom ? 'pbs-dropin__message' : `pbs-dropin__banner pbs-dropin__banner--${banner.kind}`
				}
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
		) : null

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
