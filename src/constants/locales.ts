export const PBS_UI_LOCALES = [
	{ id: 'fr-FR', label: 'Français', countryCode: 'FR' },
	{ id: 'en-US', label: 'English', countryCode: 'GB' },
	{ id: 'es-ES', label: 'Español', countryCode: 'ES' },
] as const

export type PbsUiLocale = (typeof PBS_UI_LOCALES)[number]['id']
export type PbsUiLanguage = 'fr' | 'en' | 'es' | 'de' | 'it' | 'nl' | 'pt'

const UI_LANGUAGES: readonly PbsUiLanguage[] = ['fr', 'en', 'es', 'de', 'it', 'nl', 'pt']

/**
 * @param locale locale du composant, par exemple `fr-FR`
 * @return la langue des textes du paquet, anglais à défaut
 */
// Donne la langue des textes du paquet pour une locale.
export function uiLanguageFromLocale(locale: string): PbsUiLanguage {
	const language = locale.trim().toLowerCase().split('-')[0] ?? ''
	return UI_LANGUAGES.find(item => item === language) ?? 'en'
}
