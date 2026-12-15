import { useEffect, useRef, useState } from 'react'
import { DEFAULT_LOCALE } from '../constants/defaults'
import { getPbsMessages } from '../i18n/messages'
import { mountAdyenDropin, type MountAdyenDropinHandle } from '../providers/adyen/mountAdyenDropin'
import { parseAdyenClientSession } from '../session/parseAdyenClientSession'
import { readAdyenRedirectParams } from '../session/readRedirectParams'
import { createPbsError } from '../types/errors'
import type { PbsDropinError, PbsDropinProps } from '../types'
import { debugLog } from '../utils/debugLog'

type Banner = { kind: 'success' | 'error'; text: string }

export function PbsDropin(props: PbsDropinProps) {
	const locale = props.locale?.trim() || DEFAULT_LOCALE
	const className = ['pbs-dropin', props.className].filter(Boolean).join(' ')
	const mountRef = useRef<HTMLDivElement | null>(null)
	const handleRef = useRef<MountAdyenDropinHandle | null>(null)
	const onPaymentCompletedRef = useRef(props.onPaymentCompleted)
	const onErrorRef = useRef(props.onError)
	const [banner, setBanner] = useState<Banner | null>(null)
	const [readyError, setReadyError] = useState<PbsDropinError | null>(null)

	onPaymentCompletedRef.current = props.onPaymentCompleted
	onErrorRef.current = props.onError

	useEffect(() => {
		handleRef.current?.unmount()
		handleRef.current = null
		setBanner(null)

		const uiMessages = getPbsMessages(locale)
		const psp = props.session.pspProvider?.trim().toLowerCase() ?? ''
		if (psp !== 'adyen') {
			const error = createPbsError('UNKNOWN_PSP', uiMessages.unknownPsp)
			debugLog('Unknown PSP', { pspProvider: props.session.pspProvider })
			setReadyError(error)
			onErrorRef.current?.(error)
			return
		}

		const parsed = parseAdyenClientSession(props.session.clientSession)
		if (!parsed.ok) {
			const error = {
				...parsed.error,
				message:
					parsed.error.code === 'INVALID_SESSION'
						? uiMessages.invalidSession
						: parsed.error.message,
			}
			debugLog('Invalid Adyen clientSession', { code: error.code, detail: parsed.error.message })
			setReadyError(error)
			onErrorRef.current?.(error)
			return
		}

		setReadyError(null)
		const container = mountRef.current
		if (!container) {
			return
		}

		const redirect = readAdyenRedirectParams()
		let cancelled = false

		void (async () => {
			const handle = await mountAdyenDropin(
				{
					container,
					session: parsed.session,
					locale,
					messages: uiMessages,
					redirect,
					onPaymentCompleted: result => onPaymentCompletedRef.current?.(result),
					onError: error => onErrorRef.current?.(error),
				},
				(kind, text) => {
					if (!cancelled) {
						setBanner({ kind, text })
					}
				}
			)
			if (cancelled) {
				handle.unmount()
				return
			}
			handleRef.current = handle
		})()

		return () => {
			cancelled = true
			handleRef.current?.unmount()
			handleRef.current = null
		}
	}, [props.session.clientSession, props.session.pspProvider, locale])

	return (
		<div className={className} data-testid='pbs-dropin'>
			<div className='pbs-dropin__shell' data-testid='pbs-dropin-shell'>
				{readyError && (
					<div className='pbs-dropin__banner pbs-dropin__banner--error' role='alert'>
						{readyError.message}
					</div>
				)}
				{banner && (
					<div
						className={`pbs-dropin__banner pbs-dropin__banner--${banner.kind}`}
						role={banner.kind === 'error' ? 'alert' : undefined}
					>
						{banner.text}
					</div>
				)}
				<div ref={mountRef} className='pbs-dropin__adyen' data-testid='pbs-dropin-mount' />
			</div>
		</div>
	)
}
