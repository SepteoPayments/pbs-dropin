'use client'
import { PbsDropin } from 'pbs-dropin/react'
import 'pbs-dropin/styles'

// Composant client écrit par l'intégrateur pour contourner l'absence de directive dans le paquet.
export function Checkout({ session }) {
	return <PbsDropin session={session} locale='fr-FR' />
}
