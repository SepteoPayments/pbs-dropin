import type { PaymentStatus } from '../types'

/**
 * @param status statut du PaymentIntent Stripe
 * @return le statut neutre, ou null pour une erreur de paiement
 */
// Traduit le statut d'un PaymentIntent Stripe en statut neutre.
export function mapStripeStatus(status: string | undefined): PaymentStatus | null {
	switch (status) {
		case 'succeeded':
		case 'requires_capture':
			return 'AUTHORISED'
		case 'processing':
			return 'PENDING'
		case 'requires_payment_method':
			return 'REFUSED'
		case 'canceled':
			return 'CANCELLED'
		default:
			return null
	}
}
