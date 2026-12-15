import { uiLanguageFromLocale, type PbsUiLanguage } from '../constants/locales'
import type { PaymentStatus } from '../types'

export interface PbsMessages {
	invalidSession: string
	unknownPsp: string
	sdkNotInstalled: string
	adyenMountFailed: string
	paymentError: string
	paymentCompleted: (status: PaymentStatus) => string
	paymentFailed: string
}

const FR: PbsMessages = {
	invalidSession: 'La session de paiement est invalide ou incomplète.',
	unknownPsp: 'Ce prestataire de paiement n’est pas pris en charge.',
	sdkNotInstalled: 'Le SDK de paiement n’est pas installé dans l’application hôte.',
	adyenMountFailed: 'Le formulaire de paiement n’a pas pu être affiché.',
	paymentError: 'Le paiement a échoué.',
	paymentCompleted: status => `Paiement ${status}`,
	paymentFailed: 'Paiement échoué',
}

const EN: PbsMessages = {
	invalidSession: 'The payment session is invalid or incomplete.',
	unknownPsp: 'This payment provider is not supported.',
	sdkNotInstalled: 'The payment SDK is not installed in the host application.',
	adyenMountFailed: 'The payment form could not be displayed.',
	paymentError: 'The payment failed.',
	paymentCompleted: status => `Payment ${status}`,
	paymentFailed: 'Payment failed',
}

const ES: PbsMessages = {
	invalidSession: 'La sesión de pago no es válida o está incompleta.',
	unknownPsp: 'Este proveedor de pago no es compatible.',
	sdkNotInstalled: 'El SDK de pago no está instalado en la aplicación anfitriona.',
	adyenMountFailed: 'No se ha podido mostrar el formulario de pago.',
	paymentError: 'El pago ha fallado.',
	paymentCompleted: status => `Pago ${status}`,
	paymentFailed: 'Pago fallido',
}

const BY_LANGUAGE: Record<PbsUiLanguage, PbsMessages> = {
	fr: FR,
	en: EN,
	es: ES,
}

export function getPbsMessages(locale: string): PbsMessages {
	return BY_LANGUAGE[uiLanguageFromLocale(locale)]
}
