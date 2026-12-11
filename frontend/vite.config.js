/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-auto';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
	// loadEnv reads frontend/.env. Vite does not copy .env values into process.env.
	const env = loadEnv(mode, process.cwd(), '');
	const backendUrl = env.BACKEND_URL || 'http://127.0.0.1:3000';

	return {
	server: {
		// Forward /api to the Fastify backend in development, so the browser never makes cross-origin calls.
		// ws: true also forwards the terminal WebSocket (/api/bbs/:id/terminal).
		proxy: {
			'/api': { target: backendUrl, ws: true }
		}
	},
	test: {
		include: ['src/**/*.test.js'],
		environment: 'node'
	},
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
			// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
			// See https://svelte.dev/docs/kit/adapters for more information about adapters.
			adapter: adapter()
		})
	]
	};
});
