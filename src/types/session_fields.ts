import type { CaptureMode, ConsentMode, RecurringModel } from './enums'
import type { CreateSessionLineItem } from './session'

export type PbsSessionFields = {
	amount: string
	currency: string
	reference: string
	shopperCountryCode: string
	captureMode: CaptureMode
	captureDelayHours: string
	preAuth: boolean
	moto: boolean
	tokenizationEnabled: boolean
	shopperReference: string
	recurringModel: RecurringModel
	consentMode: ConsentMode
	lineItems?: CreateSessionLineItem[]
	locale: string
}
