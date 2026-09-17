import { useEffect, useMemo, useRef, useState } from 'react'
import { createSession } from '../api/createSession'
import { isPbsApiError } from '../api/errors'
import { DEFAULT_ADYEN_ENVIRONMENT, DEFAULT_API_BASE_URL, DEFAULT_LOCALE } from '../constants/defaults'
import { getPbsMessages } from '../i18n/messages'
import { toCreateSessionRequest } from '../mappers/toCreateSessionRequest'
import type { AdyenEnvironment, CreateSessionResponse, PbsDropinProps } from '../types'
import { debugLog } from '../utils/debugLog'
import {
	firstSessionFieldError,
	validateSessionFields,
} from '../validation/validateSessionFields'

export type DropinFlowStatus = 'idle' | 'submitting' | 'ready' | 'error'

export interface UsePbsDropinFlowResult {
	status: DropinFlowStatus
	submitError: string | null
	session: CreateSessionResponse | null
	resolvedAccessToken: string
	resolvedApiBaseUrl: string
	resolvedAdyenClientKey: string
	resolvedPublicStoreId: string
	adyenEnvironment: AdyenEnvironment
	locale: string
	shopperCountryCode: string
}

export function usePbsDropinFlow(props: PbsDropinProps): UsePbsDropinFlowResult {
	const createSessionKey = props.createSessionKey ?? 0
	const [status, setStatus] = useState<DropinFlowStatus>('idle')
	const [submitError, setSubmitError] = useState<string | null>(null)
	const [session, setSession] = useState<CreateSessionResponse | null>(null)
	const propsRef = useRef(props)
	const lastProcessedKeyRef = useRef(0)
	const requestIdRef = useRef(0)
	const hadSessionRef = useRef(false)

	propsRef.current = props

	const resolvedAccessToken = props.accessToken.trim()
	const resolvedApiBaseUrl = props.apiBaseUrl?.trim() || DEFAULT_API_BASE_URL
	const resolvedAdyenClientKey = props.adyenClientKey?.trim() ?? ''
	const resolvedPublicStoreId = props.publicStoreId.trim()
	const adyenEnvironment = props.adyenEnvironment ?? DEFAULT_ADYEN_ENVIRONMENT
	const locale = props.locale.trim() || DEFAULT_LOCALE
	const shopperCountryCode = props.shopperCountryCode.trim()

	useEffect(() => {
		if (createSessionKey === 0) {
			lastProcessedKeyRef.current = 0
			requestIdRef.current += 1
			setSession(null)
			setSubmitError(null)
			setStatus('idle')
			if (hadSessionRef.current) {
				hadSessionRef.current = false
				propsRef.current.onSessionCancelled?.()
			}
			return
		}

		if (createSessionKey === lastProcessedKeyRef.current) {
			return
		}

		lastProcessedKeyRef.current = createSessionKey
		const current = propsRef.current
		const messages = getPbsMessages(current.locale)
		const fieldError = firstSessionFieldError(validateSessionFields(current))
		if (fieldError) {
			hadSessionRef.current = false
			setSession(null)
			setStatus('error')
			setSubmitError(fieldError)
			current.onError?.(new Error(fieldError))
			return
		}

		const requestId = requestIdRef.current + 1
		requestIdRef.current = requestId
		hadSessionRef.current = false
		setStatus('submitting')
		setSubmitError(null)
		setSession(null)

		void (async () => {
			try {
				const body = toCreateSessionRequest(current)
				debugLog('Creating public session', {
					apiBaseUrl: current.apiBaseUrl?.trim() || DEFAULT_API_BASE_URL,
					reference: body.reference,
				})
				const created = await createSession({
					apiBaseUrl: current.apiBaseUrl?.trim() || DEFAULT_API_BASE_URL,
					accessToken: current.accessToken.trim(),
					body,
				})
				if (requestId !== requestIdRef.current) {
					return
				}
				hadSessionRef.current = true
				setSession(created)
				setStatus('ready')
				current.onSessionCreated?.(created)
			} catch (error: unknown) {
				if (requestId !== requestIdRef.current) {
					return
				}
				const message = isPbsApiError(error)
					? `${error.status}: ${error.message}`
					: error instanceof Error
						? error.message
						: messages.sessionCreationFailed
				debugLog('Session creation failed', { message })
				hadSessionRef.current = false
				setSubmitError(message)
				setStatus('error')
				current.onError?.(error instanceof Error ? error : new Error(message))
			}
		})()
	}, [createSessionKey])

	return useMemo(
		() => ({
			status,
			submitError,
			session,
			resolvedAccessToken,
			resolvedApiBaseUrl,
			resolvedAdyenClientKey,
			resolvedPublicStoreId,
			adyenEnvironment,
			locale,
			shopperCountryCode,
		}),
		[
			status,
			submitError,
			session,
			resolvedAccessToken,
			resolvedApiBaseUrl,
			resolvedAdyenClientKey,
			resolvedPublicStoreId,
			adyenEnvironment,
			locale,
			shopperCountryCode,
		]
	)
}
