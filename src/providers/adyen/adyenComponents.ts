import {
	AmazonPay,
	ANCV,
	ApplePay,
	Bancontact,
	BcmcMobile,
	Blik,
	Card,
	EPS,
	Giftcard,
	GooglePay,
	Klarna,
	MBWay,
	MealVoucherFR,
	Multibanco,
	OnlineBankingPL,
	PayByBank,
	PayPal,
	Riverty,
	SepaDirectDebit,
	Swish,
	Trustly,
	Twint,
	Vipps,
	WeChat,
} from '@adyen/adyen-web'

// moyens de paiement embarqués : un moyen absent de la liste n'apparaît pas dans le Drop-in
export const ADYEN_COMPONENTS = [
	Card,
	ApplePay,
	GooglePay,
	PayPal,
	Klarna,
	SepaDirectDebit,
	ANCV,
	PayByBank,
	Giftcard,
	MealVoucherFR,
	Bancontact,
	BcmcMobile,
	Twint,
	Trustly,
	EPS,
	MBWay,
	Multibanco,
	Blik,
	OnlineBankingPL,
	Swish,
	Vipps,
	Riverty,
	AmazonPay,
	WeChat,
]

/**
 * @param checkout instance Adyen Checkout, après l'enregistrement des composants
 * @return les types de moyens de paiement de la session sans composant embarqué
 */
// Liste les moyens de paiement de la session que le paquet ne sait pas afficher.
export function findUnsupportedPaymentMethods(checkout: {
	paymentMethodsResponse?: { paymentMethods?: { type: string }[] }
	getComponent?: (type: string) => unknown
}): string[] {
	const getComponent = checkout.getComponent
	if (typeof getComponent !== 'function') {
		return []
	}
	return (checkout.paymentMethodsResponse?.paymentMethods ?? [])
		.map(method => method.type)
		.filter(type => !getComponent.call(checkout, type))
}
