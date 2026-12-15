export interface AdyenRedirectParams {
	sessionId: string
	redirectResult: string
}

/** Reads Adyen redirect return params from the current page URL. */
export function readAdyenRedirectParams(
	search: string = typeof window !== 'undefined' ? window.location.search : ''
): AdyenRedirectParams | null {
	const params = new URLSearchParams(search)
	const sessionId = params.get('sessionId')?.trim() ?? ''
	const redirectResult = params.get('redirectResult')?.trim() ?? ''
	if (sessionId.length === 0 || redirectResult.length === 0) {
		return null
	}
	return { sessionId, redirectResult }
}
