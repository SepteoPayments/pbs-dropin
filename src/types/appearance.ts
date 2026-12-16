import type {
	CardConfiguration,
	CustomTranslations,
	DropinConfiguration,
	PaymentMethodsConfiguration,
} from '@adyen/adyen-web'
import type {
	Appearance as StripeAppearance,
	StripeElementsOptionsClientSecret,
	StripePaymentElementOptions,
} from '@stripe/stripe-js'

// jetons communs, traduits pour chaque PSP et pour les éléments du paquet
export interface PbsAppearanceVariables {
	colorPrimary?: string
	colorOnPrimary?: string
	colorBackground?: string
	colorText?: string
	colorTextSecondary?: string
	colorDanger?: string
	colorSuccess?: string
	colorBorder?: string
	fontFamily?: string
	fontSizeBase?: string
	borderRadius?: string
}

export interface PbsAdyenAppearance {
	cssVariables?: Record<`--adyen-sdk-${string}`, string>
	cardStyles?: CardConfiguration['styles']
	translations?: CustomTranslations
	dropin?: Pick<
		DropinConfiguration,
		| 'openFirstPaymentMethod'
		| 'openFirstStoredPaymentMethod'
		| 'openPaymentMethod'
		| 'instantPaymentTypes'
		| 'showRadioButton'
		| 'showStoredPaymentMethods'
	>
	paymentMethodsConfiguration?: PaymentMethodsConfiguration
}

export interface PbsStripeAppearance {
	appearance?: StripeAppearance
	fonts?: StripeElementsOptionsClientSecret['fonts']
	paymentElement?: Pick<StripePaymentElementOptions, 'layout' | 'wallets' | 'terms' | 'business' | 'paymentMethodOrder'>
}

// le thème material de Lyra refuse le SmartForm (CLIENT_505)
export type PbsLyraTheme = 'neon' | 'classic'

export interface PbsLyraAppearance {
	theme?: PbsLyraTheme
	texts?: Partial<Record<`kr-label-${string}` | `kr-placeholder-${string}`, string>>
}

// réglages natifs de chaque PSP, appliqués après les jetons communs
export interface PbsAppearance {
	variables?: PbsAppearanceVariables
	adyen?: PbsAdyenAppearance
	stripe?: PbsStripeAppearance
	lyra?: PbsLyraAppearance
}
