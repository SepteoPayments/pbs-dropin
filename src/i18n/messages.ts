import { uiLanguageFromLocale, type PbsUiLanguage } from '../constants/locales'
import type { PaymentStatus } from '../types'

export interface PbsMessages {
	loading: string
	invalidSession: string
	sessionExpired: string
	unknownPsp: string
	sdkNotInstalled: string
	mountFailed: string
	paymentError: string
	payButton: string
	retry: string
	status: Record<PaymentStatus, string>
}

// textes à surcharger, langue par langue ou pour toutes
export type PbsMessagesOverride = Partial<Omit<PbsMessages, 'status'>> & {
	status?: Partial<Record<PaymentStatus, string>>
}

const FR: PbsMessages = {
	loading: 'Chargement du paiement…',
	invalidSession: 'Le paiement ne peut pas s’afficher : session invalide.',
	sessionExpired: 'La session de paiement a expiré. Rechargez la page pour recommencer.',
	unknownPsp: 'Le paiement ne peut pas s’afficher : prestataire non pris en charge.',
	sdkNotInstalled: 'Le paiement ne peut pas s’afficher : module de paiement manquant.',
	mountFailed: 'Le paiement n’a pas pu s’afficher. Réessayez plus tard.',
	paymentError: 'Une erreur est survenue pendant le paiement.',
	payButton: 'Payer',
	retry: 'Réessayer',
	status: {
		AUTHORISED: 'Paiement accepté.',
		PENDING: 'Paiement en cours de traitement.',
		REFUSED: 'Paiement refusé.',
		CANCELLED: 'Paiement annulé.',
	},
}

const EN: PbsMessages = {
	loading: 'Loading payment…',
	invalidSession: 'The payment cannot be displayed: invalid session.',
	sessionExpired: 'The payment session has expired. Reload the page to start again.',
	unknownPsp: 'The payment cannot be displayed: unsupported payment provider.',
	sdkNotInstalled: 'The payment cannot be displayed: payment module missing.',
	mountFailed: 'The payment could not be displayed. Please try again later.',
	paymentError: 'An error occurred during the payment.',
	payButton: 'Pay',
	retry: 'Try again',
	status: {
		AUTHORISED: 'Payment accepted.',
		PENDING: 'Payment being processed.',
		REFUSED: 'Payment declined.',
		CANCELLED: 'Payment cancelled.',
	},
}

const ES: PbsMessages = {
	loading: 'Cargando el pago…',
	invalidSession: 'El pago no se puede mostrar: sesión no válida.',
	sessionExpired: 'La sesión de pago ha caducado. Recargue la página para empezar de nuevo.',
	unknownPsp: 'El pago no se puede mostrar: proveedor de pago no compatible.',
	sdkNotInstalled: 'El pago no se puede mostrar: falta el módulo de pago.',
	mountFailed: 'No se ha podido mostrar el pago. Inténtelo de nuevo más tarde.',
	paymentError: 'Se ha producido un error durante el pago.',
	payButton: 'Pagar',
	retry: 'Reintentar',
	status: {
		AUTHORISED: 'Pago aceptado.',
		PENDING: 'Pago en curso de tramitación.',
		REFUSED: 'Pago rechazado.',
		CANCELLED: 'Pago cancelado.',
	},
}

const DE: PbsMessages = {
	loading: 'Zahlung wird geladen…',
	invalidSession: 'Die Zahlung kann nicht angezeigt werden: ungültige Sitzung.',
	sessionExpired: 'Die Zahlungssitzung ist abgelaufen. Laden Sie die Seite neu, um von vorn zu beginnen.',
	unknownPsp: 'Die Zahlung kann nicht angezeigt werden: Zahlungsanbieter wird nicht unterstützt.',
	sdkNotInstalled: 'Die Zahlung kann nicht angezeigt werden: Zahlungsmodul fehlt.',
	mountFailed: 'Die Zahlung konnte nicht angezeigt werden. Bitte versuchen Sie es später erneut.',
	paymentError: 'Bei der Zahlung ist ein Fehler aufgetreten.',
	payButton: 'Bezahlen',
	retry: 'Erneut versuchen',
	status: {
		AUTHORISED: 'Zahlung akzeptiert.',
		PENDING: 'Zahlung wird bearbeitet.',
		REFUSED: 'Zahlung abgelehnt.',
		CANCELLED: 'Zahlung abgebrochen.',
	},
}

const IT: PbsMessages = {
	loading: 'Caricamento del pagamento…',
	invalidSession: 'Il pagamento non può essere visualizzato: sessione non valida.',
	sessionExpired: 'La sessione di pagamento è scaduta. Ricarica la pagina per ricominciare.',
	unknownPsp: 'Il pagamento non può essere visualizzato: fornitore di pagamento non supportato.',
	sdkNotInstalled: 'Il pagamento non può essere visualizzato: modulo di pagamento mancante.',
	mountFailed: 'Non è stato possibile visualizzare il pagamento. Riprova più tardi.',
	paymentError: 'Si è verificato un errore durante il pagamento.',
	payButton: 'Paga',
	retry: 'Riprova',
	status: {
		AUTHORISED: 'Pagamento accettato.',
		PENDING: 'Pagamento in corso di elaborazione.',
		REFUSED: 'Pagamento rifiutato.',
		CANCELLED: 'Pagamento annullato.',
	},
}

const NL: PbsMessages = {
	loading: 'Betaling wordt geladen…',
	invalidSession: 'De betaling kan niet worden weergegeven: ongeldige sessie.',
	sessionExpired: 'De betaalsessie is verlopen. Laad de pagina opnieuw om opnieuw te beginnen.',
	unknownPsp: 'De betaling kan niet worden weergegeven: betaalprovider niet ondersteund.',
	sdkNotInstalled: 'De betaling kan niet worden weergegeven: betaalmodule ontbreekt.',
	mountFailed: 'De betaling kon niet worden weergegeven. Probeer het later opnieuw.',
	paymentError: 'Er is een fout opgetreden tijdens de betaling.',
	payButton: 'Betalen',
	retry: 'Opnieuw proberen',
	status: {
		AUTHORISED: 'Betaling geaccepteerd.',
		PENDING: 'Betaling wordt verwerkt.',
		REFUSED: 'Betaling geweigerd.',
		CANCELLED: 'Betaling geannuleerd.',
	},
}

const PT: PbsMessages = {
	loading: 'A carregar o pagamento…',
	invalidSession: 'O pagamento não pode ser apresentado: sessão inválida.',
	sessionExpired: 'A sessão de pagamento expirou. Recarregue a página para recomeçar.',
	unknownPsp: 'O pagamento não pode ser apresentado: prestador de pagamento não suportado.',
	sdkNotInstalled: 'O pagamento não pode ser apresentado: módulo de pagamento em falta.',
	mountFailed: 'Não foi possível apresentar o pagamento. Tente novamente mais tarde.',
	paymentError: 'Ocorreu um erro durante o pagamento.',
	payButton: 'Pagar',
	retry: 'Tentar novamente',
	status: {
		AUTHORISED: 'Pagamento aceite.',
		PENDING: 'Pagamento em processamento.',
		REFUSED: 'Pagamento recusado.',
		CANCELLED: 'Pagamento cancelado.',
	},
}

const BY_LANGUAGE: Record<PbsUiLanguage, PbsMessages> = {
	fr: FR,
	en: EN,
	es: ES,
	de: DE,
	it: IT,
	nl: NL,
	pt: PT,
}

/**
 * @param locale locale du composant, par exemple `fr-FR`
 * @param override textes fournis par l'intégrateur, prioritaires sur ceux du paquet
 * @return les textes affichés dans la langue de la locale, anglais à défaut
 */
// Donne les textes affichés au client, avec les surcharges de l'intégrateur.
export function getPbsMessages(locale: string, override?: PbsMessagesOverride): PbsMessages {
	const base = BY_LANGUAGE[uiLanguageFromLocale(locale)]
	if (!override) {
		return base
	}
	return { ...base, ...override, status: { ...base.status, ...override.status } }
}
