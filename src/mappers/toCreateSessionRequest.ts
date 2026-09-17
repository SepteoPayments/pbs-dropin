import type { CreateSessionRequest, PbsDropinProps } from '../types'
import { majorAmountToCents } from '../utils/amount'
import { resolveSessionLineItems } from '../utils/lineItems'

export function toCreateSessionRequest(props: PbsDropinProps): CreateSessionRequest {
	const amountValue = majorAmountToCents(props.amount)
	if (amountValue === null) {
		throw new Error('Invalid amount')
	}

	const capture: CreateSessionRequest['capture'] = { mode: props.captureMode }
	if (props.captureMode === 'DELAYED') {
		capture.delayHours = Number.parseInt(props.captureDelayHours, 10)
	}

	const tokenization = props.tokenizationEnabled
		? {
				shopperReference: props.shopperReference.trim(),
				recurringModel: props.recurringModel,
				consentMode: props.consentMode,
			}
		: null

	const request: CreateSessionRequest = {
		amount: {
			value: amountValue,
			currency: props.currency.trim().toUpperCase(),
		},
		reference: props.reference.trim(),
		publicStoreId: props.publicStoreId.trim(),
		returnUrl: props.returnUrl.trim(),
		capture,
		tokenization,
		moto: props.moto,
		preAuth: props.preAuth && props.captureMode === 'MANUAL',
	}

	const country = props.shopperCountryCode.trim().toUpperCase()
	if (country.length > 0) {
		request.shopperCountryCode = country
	}

	const lineItems = resolveSessionLineItems(props.lineItems)
	if (lineItems) {
		request.lineItems = lineItems
	}

	return request
}
