// Deux configurations d'intégrateur : celle par défaut, puis celle du README pour un test qui monte le formulaire.
module.exports = {
	projects: [
		{ displayName: 'default', testEnvironment: 'jsdom', testMatch: ['<rootDir>/tests/checkout.test.jsx'] },
		{
			displayName: 'css-mapped',
			testEnvironment: 'jsdom',
			testMatch: ['<rootDir>/tests/mounted.test.jsx'],
			moduleNameMapper: { '\\.css$': '<rootDir>/test/empty-module.js' },
		},
	],
}
