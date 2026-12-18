import { mapAdyenResultCode as mapAdyenResultCodeInternal } from '../payment/mapAdyenResultCode'
import { parseAdyenClientSession as parseAdyenClientSessionInternal } from '../session/parseAdyenClientSession'
import type {
	AdyenClientSession as AdyenClientSessionInternal,
	AdyenEnvironment as AdyenEnvironmentInternal,
	AdyenGooglePayConfig as AdyenGooglePayConfigInternal,
} from '../types'

export { PbsDropin } from './PbsDropin'
export type { PbsDropinVueProps as PbsDropinProps } from './PbsDropin'
export { PBS_UI_LOCALES } from '../constants/locales'
export { createPbsError } from '../types/errors'

/** @deprecated propre à Adyen, retiré en 2.0.0 : le composant lit lui-même la session */
export const parseAdyenClientSession = parseAdyenClientSessionInternal
/** @deprecated propre à Adyen, retiré en 2.0.0 : le statut neutre arrive dans `onPaymentCompleted` */
export const mapAdyenResultCode = mapAdyenResultCodeInternal
/** @deprecated propre à Adyen, retiré en 2.0.0 */
export type AdyenClientSession = AdyenClientSessionInternal
/** @deprecated propre à Adyen, retiré en 2.0.0 */
export type AdyenEnvironment = AdyenEnvironmentInternal
/** @deprecated propre à Adyen, retiré en 2.0.0 */
export type AdyenGooglePayConfig = AdyenGooglePayConfigInternal

export type { PbsUiLanguage, PbsUiLocale } from '../constants/locales'
export type { PbsMessages, PbsMessagesOverride } from '../i18n/messages'
export type {
	PaymentStatus,
	PbsAdyenAppearance,
	PbsAppearance,
	PbsAppearanceVariables,
	PbsLyraAppearance,
	PbsLyraTheme,
	PbsStripeAppearance,
	PbsDropinError,
	PbsDropinBaseProps,
	PbsMessage,
	PbsPaymentResult,
	PbsErrorCode,
	PbsSessionProp,
	PspProvider,
} from '../types'
