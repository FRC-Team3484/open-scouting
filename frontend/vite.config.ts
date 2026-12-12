import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { withPwa } from '@vite-pwa/sveltekit';
import { defineConfig } from 'vite';
import { sveltePhosphorOptimize } from 'phosphor-svelte/vite';

function restartOnChangelogChange() {
	return {
		name: "restart-on-changelog-change",

		configureServer(server) {
			const logsPath =
				"src/lib/components/generic/changelog/logs/";

			server.watcher.on("add", async (file) => {
				if (file.includes(logsPath)) {
					console.log("A new changelog file was created. Restarting server.");
					await server.restart();
				}
			});

			server.watcher.on("unlink", async (file) => {
				if (file.includes(logsPath)) {
					console.log("A new changelog file was deleted. Restarting server.");
					await server.restart();
				}
			});
		}
	};
}

export default defineConfig({
	plugins: [
		tailwindcss(),
		// sveltekit({
		// 	// Consult https://svelte.dev/docs/kit/integrations
		// 	// for more information about preprocessors
		// 	preprocess: vitePreprocess(),
		// 	adapter: adapter(),
		// 	serviceWorker: { register: false },
		// 	env: { dir: ".." }
		// }),
		restartOnChangelogChange(),
		withPwa({
			preprocess: vitePreprocess(),
			adapter: adapter(),
			serviceWorker: { register: false },
			env: { dir: ".." }
		}, 
		{
			strategies: 'generateSW',
			registerType: 'autoUpdate',
			devOptions: { enabled: false, type: 'module' },
			includeAssets: [
				'favicon.ico',
				'apple-touch-icon.png',
				// 'mask-icon.svg'
			],
			manifest: {
				name: 'Open Scouting',
				short_name: 'Open Scouting',
				description: 'An open source application for easier scouting at FIRST robotics competitions',
				theme_color: '#ffffff',
				icons: [
				{
					src: '/pwa-192x192.png',
					sizes: '192x192',
					type: 'image/png'
				},
				{
					src: '/pwa-512x512.png',
					sizes: '512x512',
					type: 'image/png'
				}
				]
			},
			generateSW: { 
				globPatterns: [
					'client/**/*.{js,css,ico,png,svg,webp,webmanifest}', 
					'prerendered/**/*.{html,json}'
				]
			}
		}),
		sveltePhosphorOptimize(),
	],
	optimizeDeps: {
		exclude: [
			'@sveltejs/kit', 
			'layerchart', 
			'svelte-sonner', 
			'phosphor-svelte', 
			'mode-watcher'
		]
	},
	build: {
		sourcemap: false
	},
	server: {
        proxy: {
            "/uploads": "http://localhost:8000",
        },
    },
});
