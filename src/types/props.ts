import type { ReactNode } from 'react'
import type { PaymentStatus, PbsErrorCode, PspProvider } from './enums'
import type { PbsAppearance } from './appearance'
import type { PbsDropinError } from './errors'
import type { PbsMessagesOverride } from '../i18n/messages'
import type { PbsSessionProp } from './session'

export interface PbsPaymentResult {
	status: PaymentStatus
	pspProvider: PspProvider
	// statut brut du PSP : resultCode Adyen, statut du PaymentIntent Stripe, orderStatus Lyra
	pspResultCode: string
	// session Adyen, PaymentIntent Stripe ou transaction Lyra, quand le PSP le donne
	sessionId?: string
}

export interface PbsMessage {
	kind: 'success' | 'error'
	// texte de la langue affichée, surchargé par la prop messages
	text: string
	// statut du paiement, pour un résultat final
	status?: PaymentStatus
	// code d'erreur, pour une erreur technique
	code?: PbsErrorCode
	// nouvel essai sur la même session, présent quand il a un sens
	retry?: () => void
}

export type PbsDropinProps = {
	/** Copy of `clientSession` + `pspProvider` from the session API response. */
	session: PbsSessionProp
	/** UI locale (e.g. `fr-FR`). Default `fr-FR`. */
	locale?: string
	className?: string
	/** Client-side display only — webhook remains the source of truth. */
	onPaymentCompleted?: (result: PbsPaymentResult) => void
	// paiement refusé ou annulé, appelé en plus de onPaymentCompleted
	onPaymentFailed?: (result: PbsPaymentResult) => void
	onError?: (error: PbsDropinError) => void
	// appelé quand le formulaire du PSP est prêt à être utilisé
	onReady?: () => void
	// textes affichés à surcharger
	messages?: PbsMessagesOverride
	// personnalisation visuelle : jetons communs et réglages natifs de chaque PSP
	appearance?: PbsAppearance
	// bandeaux de résultat et d'erreur affichés, vrai par défaut
	showMessages?: boolean
	// place des bandeaux par rapport au formulaire, au-dessus par défaut
	messagesPosition?: 'top' | 'bottom'
	// contenu du bandeau à la place de celui du paquet
	renderMessage?: (message: PbsMessage) => ReactNode
	// message courant, ou null quand il disparaît, pour l'afficher ailleurs dans la page
	onMessage?: (message: PbsMessage | null) => void
	// journal de débogage dans la console, coupé par défaut
	debug?: boolean
}
