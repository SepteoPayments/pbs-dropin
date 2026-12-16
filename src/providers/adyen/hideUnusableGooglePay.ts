// marques Adyen que Google Pay sait traiter (même table qu'Adyen Web)
const GOOGLE_PAY_BRANDS = new Set(['mc', 'amex', 'visa', 'elodebit', 'elo', 'interac', 'discover', 'jcb', 'electron', 'maestro'])

interface PaymentMethodEntry {
	type: string
	brands?: string[]
}

/**
 * @param checkout instance Adyen Checkout, après l'initialisation de la session
 * @return les marques Google Pay inutilisables quand Google Pay a été retiré, sinon null
 */
// Retire Google Pay de la liste quand aucune de ses marques n'est un réseau Google Pay.
export function hideUnusableGooglePay(checkout: {
	paymentMethodsResponse?: { paymentMethods?: PaymentMethodEntry[] }
}): string[] | null {
	const response = checkout.paymentMethodsResponse
	const methods = response?.paymentMethods
	const googlePay = methods?.find(method => method.type === 'googlepay')
	const brands = googlePay?.brands ?? []
	// sans marques, Adyen Web prend ses réseaux par défaut
	if (!response || !methods || brands.length === 0 || brands.some(brand => GOOGLE_PAY_BRANDS.has(brand))) {
		return null
	}
	response.paymentMethods = methods.filter(method => method.type !== 'googlepay')
	return brands
}
