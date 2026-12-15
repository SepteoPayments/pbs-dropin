import { createPbsError } from '../types/errors'
import type { AdyenClientSession, AdyenEnvironment, AdyenGooglePayConfig, PbsDropinError } from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readRequiredString(
	record: Record<string, unknown>,
	field: string
): { ok: true; value: string } | { ok: false; error: PbsDropinError } {
	const value = record[field]
	if (typeof value !== 'string' || value.trim().length === 0) {
		return {
			ok: false,
			error: createPbsError('INVALID_SESSION', `${field} is missing or empty in clientSession`),
		}
	}
	return { ok: true, value: value.trim() }
}

function readEnvironment(
	record: Record<string, unknown>
): { ok: true; value: AdyenEnvironment } | { ok: false; error: PbsDropinError } {
	const value = record['environment']
	if (value === 'test' || value === 'live') {
		return { ok: true, value }
	}
	return {
		ok: false,
		error: createPbsError(
			'INVALID_SESSION',
			'environment must be "test" or "live" in clientSession'
		),
	}
}

function readGooglePay(
	raw: unknown
): { ok: true; value: AdyenGooglePayConfig | undefined } | { ok: false; error: PbsDropinError } {
	if (raw === undefined || raw === null) {
		return { ok: true, value: undefined }
	}
	if (!isRecord(raw)) {
		return {
			ok: false,
			error: createPbsError('INVALID_SESSION', 'googlePay must be an object when present'),
		}
	}
	const merchantId = readRequiredString(raw, 'merchantId')
	if (!merchantId.ok) {
		return {
			ok: false,
			error: createPbsError('INVALID_SESSION', 'googlePay.merchantId is missing or empty'),
		}
	}
	const merchantOrigin = readRequiredString(raw, 'merchantOrigin')
	if (!merchantOrigin.ok) {
		return {
			ok: false,
			error: createPbsError('INVALID_SESSION', 'googlePay.merchantOrigin is missing or empty'),
		}
	}
	const authJwt = readRequiredString(raw, 'authJwt')
	if (!authJwt.ok) {
		return {
			ok: false,
			error: createPbsError('INVALID_SESSION', 'googlePay.authJwt is missing or empty'),
		}
	}
	return {
		ok: true,
		value: {
			merchantId: merchantId.value,
			merchantOrigin: merchantOrigin.value,
			authJwt: authJwt.value,
		},
	}
}

export type ParseAdyenClientSessionResult =
	| { ok: true; session: AdyenClientSession }
	| { ok: false; error: PbsDropinError }

export function parseAdyenClientSession(clientSession: string): ParseAdyenClientSessionResult {
	let parsed: unknown
	try {
		parsed = JSON.parse(clientSession) as unknown
	} catch {
		return {
			ok: false,
			error: createPbsError('INVALID_SESSION', 'clientSession is not valid JSON'),
		}
	}

	if (!isRecord(parsed)) {
		return {
			ok: false,
			error: createPbsError('INVALID_SESSION', 'clientSession must be a JSON object'),
		}
	}

	const id = readRequiredString(parsed, 'id')
	if (!id.ok) {
		return id
	}
	const sessionData = readRequiredString(parsed, 'sessionData')
	if (!sessionData.ok) {
		return sessionData
	}
	const clientKey = readRequiredString(parsed, 'clientKey')
	if (!clientKey.ok) {
		return clientKey
	}
	const environment = readEnvironment(parsed)
	if (!environment.ok) {
		return environment
	}
	const googlePay = readGooglePay(parsed['googlePay'])
	if (!googlePay.ok) {
		return googlePay
	}

	return {
		ok: true,
		session: {
			id: id.value,
			sessionData: sessionData.value,
			clientKey: clientKey.value,
			environment: environment.value,
			googlePay: googlePay.value,
		},
	}
}
