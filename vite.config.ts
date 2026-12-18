import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const externals = [
	'react',
	'react-dom',
	'react/jsx-runtime',
	'react/jsx-dev-runtime',
	'vue',
	'@adyen/adyen-web',
	'@stripe/stripe-js',
	'@lyracom/embedded-form-glue',
]

function isExternal(id: string): boolean {
	return externals.some(pkg => id === pkg || id.startsWith(`${pkg}/`))
}

// directive Next.js : le composant monte un SDK de paiement, il ne tourne que côté client
const useClient = (chunk: { isEntry: boolean; name?: string; fileName?: string }) => {
	if (!chunk.isEntry) {
		return ''
	}
	// Vue entry must not get "use client"
	const name = chunk.name ?? ''
	if (name.includes('vue') || String(chunk.fileName ?? '').includes('vue')) {
		return ''
	}
	return '"use client";'
}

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
				entry: {
					index: 'src/index.ts',
					'react/index': 'src/react/index.ts',
					'vue/index': 'src/vue/index.ts',
				},
			},
			rollupOptions: {
				external: isExternal,
				output: [
					{
						format: 'es',
						entryFileNames: '[name].js',
						chunkFileNames: 'chunks/[name]-[hash].js',
						banner: chunk => useClient(chunk),
					},
					{
						format: 'cjs',
						entryFileNames: chunk => {
							if (chunk.name === 'react/index') {
								return 'react/index.cjs'
							}
							if (chunk.name === 'vue/index') {
								return 'vue/index.cjs'
							}
							return 'index.cjs'
						},
						chunkFileNames: 'chunks/[name]-[hash].cjs',
						banner: chunk => useClient(chunk),
						exports: 'named',
					},
				],
			},
		},
	}
})
