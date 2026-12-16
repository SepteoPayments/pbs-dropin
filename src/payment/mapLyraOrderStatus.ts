import type { PaymentStatus } from '../types'

/**
 * @param orderStatus `clientAnswer.orderStatus` renvoyé par Lyra
 * @return le statut neutre, ou null pour une erreur de paiement
 */
// Traduit le statut d'une commande Lyra en statut neutre.
export function mapLyraOrderStatus(orderStatus: string | undefined): PaymentStatus | null {
	switch (orderStatus) {
		case 'PAID':
			return 'AUTHORISED'
		case 'RUNNING':
			return 'PENDING'
		case 'UNPAID':
			return 'REFUSED'
		case 'ABANDONED':
			return 'CANCELLED'
		default:
			return null
	}
}
