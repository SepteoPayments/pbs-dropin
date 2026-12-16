export type PspProvider = 'adyen' | 'stripe' | 'lyra'

export type AdyenEnvironment = 'test' | 'live'

export type PaymentStatus = 'AUTHORISED' | 'PENDING' | 'REFUSED' | 'CANCELLED'

export type PbsErrorCode =
	| 'INVALID_SESSION'
	| 'SESSION_EXPIRED'
	| 'UNKNOWN_PSP'
	| 'SDK_NOT_INSTALLED'
	| 'MOUNT_FAILED'
	| 'PAYMENT_ERROR'
	| 'CONFIGURATION_ERROR'
