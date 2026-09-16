import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createSession } from '../api/createSession'
import { isPbsApiError } from '../api/errors'
import { resolveCurrencyOptions } from '../constants/currencies'
import { DEFAULT_ADYEN_ENVIRONMENT, DEFAULT_API_BASE_URL } from '../constants/defaults'
import { resolveAvailableLocales } from '../constants/locales'
import { formToSessionRequest } from '../mappers/formToSessionRequest'
import type {
	AdyenEnvironment,
	CreateSessionResponse,
	PbsDropinProps,
	SessionFormValues,
} from '../types'
import { applySessionFormChange } from '../utils/applySessionFormChange'
import { createDefaultSessionForm } from '../utils/defaultForm'
import { debugLog } from '../utils/debugLog'
import { resolveHybridValue } from '../utils/hybridValue'
import { getPbsMessages } from '../i18n/messages'
import {
	hasSessionFormErrors,
	validateSessionForm,
	type SessionFormErrors,
} from '../validation/validateSessionForm'

export type DropinFlowStatus = 'idle' | 'submitting' | 'ready' | 'error'

export interface UsePbsDropinFlowResult {
	form: SessionFormValues
	errors: SessionFormErrors
	status: DropinFlowStatus
	submitError: string | null
	session: CreateSessionResponse | null
	resolvedAccessToken: string
	resolvedApiBaseUrl: string
	resolvedAdyenClientKey: string
	resolvedPublicStoreId: string
	adyenEnvironment: AdyenEnvironment
	locale: string
	availableLocales: string[]
	showLanguageSelector: boolean
	currencyOptions: string[]
	canSubmit: boolean
	updateField: <K extends keyof SessionFormValues>(key: K, value: SessionFormValues[K]) => void
	submit: () => Promise<void>
	resetSession: () => void
}

export function usePbsDropinFlow(props: PbsDropinProps): UsePbsDropinFlowResult {
	const [form, setForm] = useState<SessionFormValues>(() => createDefaultSessionForm(props))
	const [errors, setErrors] = useState<SessionFormErrors>({})
	const [status, setStatus] = useState<DropinFlowStatus>('idle')
	const [submitError, setSubmitError] = useState<string | null>(null)
	const [session, setSession] = useState<CreateSessionResponse | null>(null)
	const suppressSubmitRef = useRef(false)
	const sessionRequestIdRef = useRef(0)

	const resolvedAccessToken = props.accessToken.trim()
	const resolvedApiBaseUrl =
		resolveHybridValue(form.apiBaseUrl, props.apiBaseUrl) || DEFAULT_API_BASE_URL
	const resolvedAdyenClientKey = resolveHybridValue(form.adyenClientKey, props.adyenClientKey)
	const resolvedPublicStoreId = props.publicStoreId.trim()
	const resolvedReturnUrl = props.returnUrl.trim()
	const adyenEnvironment = props.adyenEnvironment ?? DEFAULT_ADYEN_ENVIRONMENT
	const availableLocales = resolveAvailableLocales(props.locales)
	const showLanguageSelector = availableLocales.length > 1
	const locale = form.locale
	const currencyOptions = resolveCurrencyOptions(props.currencies)

	const canSubmit =
		form.provider === 'adyen' &&
		status !== 'submitting' &&
		session === null &&
		resolvedAccessToken.length > 0 &&
		resolvedPublicStoreId.length > 0 &&
		resolvedReturnUrl.length > 0

	const updateField = useCallback(
		<K extends keyof SessionFormValues>(key: K, value: SessionFormValues[K]) => {
			setForm(previous => applySessionFormChange(previous, key, value))
		},
		[]
	)

	useEffect(() => {
		setForm(previous => ({
			...previous,
			accessToken: props.accessToken,
			publicStoreId: props.publicStoreId,
			returnUrl: props.returnUrl,
			...(props.consentMode !== undefined ? { consentMode: props.consentMode } : {}),
		}))
	}, [props.accessToken, props.publicStoreId, props.returnUrl, props.consentMode])

	const resetSession = useCallback(() => {
		suppressSubmitRef.current = true
		sessionRequestIdRef.current += 1
		setSession(null)
		setSubmitError(null)
		setStatus('idle')
		props.onSessionCancelled?.()
		window.setTimeout(() => {
			suppressSubmitRef.current = false
		}, 250)
	}, [props.onSessionCancelled])

	const submit = useCallback(async () => {
		if (suppressSubmitRef.current) {
			return
		}

		if (form.provider !== 'adyen') {
			setSubmitError(getPbsMessages(locale).stripeUnavailable)
			setStatus('error')
			return
		}

		const nextErrors = validateSessionForm({
			form,
			accessToken: props.accessToken,
			publicStoreId: props.publicStoreId,
			returnUrl: props.returnUrl,
			apiBaseUrlProp: props.apiBaseUrl,
			locale,
			lineItemsFromProps: props.lineItems,
		})
		setErrors(nextErrors)
		if (hasSessionFormErrors(nextErrors)) {
			setStatus('error')
			setSubmitError(getPbsMessages(locale).fixFormErrors)
			return
		}

		const requestId = sessionRequestIdRef.current + 1
		sessionRequestIdRef.current = requestId
		setStatus('submitting')
		setSubmitError(null)

		try {
			const body = formToSessionRequest(
				{
					...form,
					publicStoreId: resolvedPublicStoreId,
					returnUrl: resolvedReturnUrl,
				},
				{ lineItems: props.lineItems }
			)
			debugLog('Creating public session', {
				apiBaseUrl: resolvedApiBaseUrl,
				reference: body.reference,
			})
			const created = await createSession({
				apiBaseUrl: resolvedApiBaseUrl,
				accessToken: resolvedAccessToken,
				body,
			})
			if (requestId !== sessionRequestIdRef.current) {
				return
			}
			setSession(created)
			setStatus('ready')
			props.onSessionCreated?.(created)
		} catch (error: unknown) {
			if (requestId !== sessionRequestIdRef.current) {
				return
			}
			const message = isPbsApiError(error)
				? `${error.status}: ${error.message}`
				: error instanceof Error
					? error.message
					: getPbsMessages(locale).sessionCreationFailed
			debugLog('Session creation failed', { message })
			setSubmitError(message)
			setStatus('error')
			props.onError?.(error instanceof Error ? error : new Error(message))
		}
	}, [
		form,
		props,
		resolvedAccessToken,
		resolvedApiBaseUrl,
		resolvedPublicStoreId,
		resolvedReturnUrl,
		locale,
	])

	return useMemo(
		() => ({
			form,
			errors,
			status,
			submitError,
			session,
			resolvedAccessToken,
			resolvedApiBaseUrl,
			resolvedAdyenClientKey,
			resolvedPublicStoreId,
			adyenEnvironment,
			locale,
			availableLocales,
			showLanguageSelector,
			currencyOptions,
			canSubmit,
			updateField,
			submit,
			resetSession,
		}),
		[
			form,
			errors,
			status,
			submitError,
			session,
			resolvedAccessToken,
			resolvedApiBaseUrl,
			resolvedAdyenClientKey,
			resolvedPublicStoreId,
			adyenEnvironment,
			locale,
			availableLocales,
			showLanguageSelector,
			currencyOptions,
			canSubmit,
			updateField,
			submit,
			resetSession,
		]
	)
}
