import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	plugins: [react()],
	test: {
		environment: 'jsdom',
		globals: false,
		setupFiles: ['./vitest.setup.ts'],
		include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
		coverage: {
			provider: 'v8',
			include: ['src/**'],
			exclude: [
				'src/vue/**', // covered by tests/vue; Vue runtime branches keep thresholds noisy
				'src/css.d.ts',
			],
			reporter: ['text-summary'],
			// seuils un peu sous le niveau atteint en 1.1.0 : une baisse nette fait échouer la suite
			thresholds: { statements: 90, branches: 82, functions: 95, lines: 90 },
		},
	},
})
