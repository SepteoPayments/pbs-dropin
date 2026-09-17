import { getPbsMessages } from '../i18n/messages'
import type { PbsDropinProps } from '../types'
import { majorAmountToCents } from '../utils/amount'

export type SessionFieldErrors = Partial<
	Record<
		| 'accessToken'
		| 'apiBaseUrl'
		| 'publicStoreId'
		| 'amount'
		| 'currency'
		| 'reference'
		| 'returnUrl'
		| 'captureDelayHours'
		| 'shopperReference'
		| 'recurringModel'
		| 'shopperCountryCode',
		string
	>
>

function required(value: string | undefined, message: string): string | undefined {
	if (!value || value.trim().length === 0) {
		return message
	}
	return undefined
}

export function validateSessionFields(props: PbsDropinProps): SessionFieldErrors {
	const messages = getPbsMessages(props.locale)
	const errors: SessionFieldErrors = {}

	const accessTokenError = required(props.accessToken, messages.accessTokenRequired)
	if (accessTokenError) errors.accessToken = accessTokenError

	const apiBaseUrlError = required(props.apiBaseUrl, messages.apiBaseUrlRequired)
	if (apiBaseUrlError) errors.apiBaseUrl = apiBaseUrlError

	const publicStoreIdError = required(props.publicStoreId, messages.publicStoreIdRequired)
	if (publicStoreIdError) errors.publicStoreId = publicStoreIdError

	const amountError = required(props.amount, messages.amountRequired)
	if (amountError) {
		errors.amount = amountError
	} else if (majorAmountToCents(props.amount) === null) {
		errors.amount = messages.amountInvalid
	}

	const currencyError = required(props.currency, messages.currencyRequired)
	if (currencyError) errors.currency = currencyError

	const referenceError = required(props.reference, messages.referenceRequired)
	if (referenceError) errors.reference = referenceError

	const returnUrlError = required(props.returnUrl, messages.returnUrlRequired)
	if (returnUrlError) errors.returnUrl = returnUrlError

	if (props.captureMode === 'DELAYED') {
		const delayError = required(props.captureDelayHours, messages.delayHoursRequired)
		if (delayError) errors.captureDelayHours = delayError
	}

	if (props.tokenizationEnabled) {
		const shopperRefError = required(props.shopperReference, messages.shopperReferenceRequired)
		if (shopperRefError) errors.shopperReference = shopperRefError
		if (!props.recurringModel) {
			errors.recurringModel = messages.recurringModelRequired
		}
	}

	const countryError = required(props.shopperCountryCode, messages.shopperCountryRequired)
	if (countryError) errors.shopperCountryCode = countryError

	return errors
}

export function firstSessionFieldError(errors: SessionFieldErrors): string | undefined {
	return Object.values(errors).find((message): message is string => Boolean(message))
}

export function hasSessionFieldErrors(errors: SessionFieldErrors): boolean {
	return firstSessionFieldError(errors) !== undefined
}
