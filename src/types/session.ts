import type { AdyenEnvironment, PspProvider } from './enums'

export interface PbsSessionProp {
	/** Opaque JSON string from POST /sessions. */
	clientSession: string
	pspProvider: string
}

export interface AdyenGooglePayConfig {
	merchantId: string
	merchantOrigin: string
	authJwt: string
}

/** Parsed Adyen payload inside `clientSession` (US 3713). */
export interface AdyenClientSession {
	id: string
	sessionData: string
	clientKey: string
	environment: AdyenEnvironment
	googlePay?: AdyenGooglePayConfig
}

// champs du clientSession Stripe
export interface StripeClientSession {
	publishableKey: string
	clientSecret: string
	returnUrl: string
	stripeAccount?: string
}

// champs du clientSession Lyra
export interface LyraClientSession {
	endpoint: string
	publicKey: string
	formToken: string
}

export type SupportedPspProvider = PspProvider
