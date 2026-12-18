import type { ReactNode } from 'react'
import type { PbsDropinBaseProps, PbsMessage } from '../types/props'

/** React entry props: shared base + optional custom banner renderer. */
export type PbsDropinProps = PbsDropinBaseProps & {
	// contenu du bandeau à la place de celui du paquet
	renderMessage?: (message: PbsMessage) => ReactNode
}
