import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const externals = [
	'react',
	'react-dom',
	'react/jsx-runtime',
	'react/jsx-dev-runtime',
	'@adyen/adyen-web',
	'@stripe/stripe-js',
	'@lyracom/embedded-form-glue',
]

function isExternal(id: string): boolean {
	return externals.some(pkg => id === pkg || id.startsWith(`${pkg}/`))
}

// directive Next.js : le composant monte un SDK de paiement, il ne tourne que côté client
const useClient = (chunk: { isEntry: boolean }) => (chunk.isEntry ? '"use client";' : '')

export default defineConfig(({ command }) => {
	if (command === 'serve') {
		return {
			plugins: [react()],
		}
	}

	return {
		plugins: [react()],
		build: {
			lib: {
				entry: 'src/index.ts',
			},
			rollupOptions: {
				external: isExternal,
				output: [
					{ format: 'es', entryFileNames: 'index.js', chunkFileNames: 'chunks/[name]-[hash].js', banner: useClient },
					{
						format: 'cjs',
						entryFileNames: 'index.cjs',
						chunkFileNames: 'chunks/[name]-[hash].cjs',
						banner: useClient,
						exports: 'named',
					},
				],
			},
		},
	}
})
