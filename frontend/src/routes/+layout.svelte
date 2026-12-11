<script lang="ts">
	import "../app.css";
	import { onMount } from 'svelte';
	import { pwaInfo } from 'virtual:pwa-info'; // gives you the manifest link tag
	import { PUBLIC_MODE } from '$app/env/public';

	import { main } from "#lib/utils/main.ts";
	import favicon from '#lib/assets/favicon.svg';
	import { ModeWatcher } from "mode-watcher";
	import { Toaster } from "#lib/components/ui/sonner/index.ts";
	import Menu from "#lib/components/menu/Menu.svelte";
	import NavBar from "#lib/components/generic/NavBar.svelte";

	import "#lib/utils/sync.ts";
	import Changelog from "#lib/components/generic/changelog/Changelog.svelte";
	import type { LayoutProps } from "./$types";
	import { authenticate } from "#lib/utils/auth.ts";

	let { data, children }: LayoutProps = $props();

	// put the <link rel="manifest"> into the head
	let webManifest = pwaInfo ? pwaInfo.webManifest.linkTag : '';

	/**
	 * Register the service worker
	 */
	onMount(async () => {
		authenticate();
		main();

		if (!pwaInfo || PUBLIC_MODE == "dev") return; // plugin not active, skip
		try {
			// dynamic import so this only runs in the browser (no SSR trouble)
			const { registerSW } = await import('virtual:pwa-register');
			registerSW({
				immediate: true, // register immediately
				onRegistered(r) {
				console.log('SW registered:', r);
				},
				onRegisterError(err) {
				console.error('SW registration error:', err);
				}
			});
			} catch (err) {
			console.error('failed to register SW', err);
		}
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	{@html webManifest}
</svelte:head>

<div class="min-h-screen flex flex-col">
	<!-- Universal components -->
	<NavBar />
	<ModeWatcher />
	<Toaster position="top-right" closeButton />
	<Menu />
	<Changelog />

	<!-- Pad the top for navigation bar -->
	<main class="flex-1 pt-24 md:pt-28">
		{@render children?.()}
	</main>
</div>
