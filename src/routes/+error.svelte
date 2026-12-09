<script lang="ts">
	import { page } from '$app/state';
	import Button from '../components/Button.svelte';
	import PageHero from '../components/PageHero.svelte';
	import Prose from '../components/Prose.svelte';
	import Section from '../components/Section.svelte';

	const status = $derived(page.status || 500);
	const isNotFound = $derived(status === 404);
	const title = $derived(isNotFound ? 'Path not found' : 'Something broke');
	const errorId = $derived((page.error as { id?: string } | null)?.id);
</script>

<svelte:head>
	<title>{status} · {title} · Mudcrab</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main id="main" tabindex="-1" class="pb-12 lg:pb-16">
	<PageHero compact scrim fx="snow" {title} image="/images/valley.webp" position="center 35%">
		<p>
			{#if isNotFound}
				This trail leads nowhere in the hold. The page may have moved or never existed.
			{:else}
				We hit an unexpected snag while loading this page. Try again in a moment.
			{/if}
		</p>
	</PageHero>

	<Section id="next" heading="Where to go from here">
		<Prose>
			<p>
				{#if isNotFound}
					Head back to the home camp or open the setup guide to get Mudcrab running.
				{:else}
					If this keeps happening, share the reference code below on Discord so we can trace it.
				{/if}
			</p>
			{#if !isNotFound && errorId}
				<p class="text-caption text-base-content/75">Reference: {errorId}</p>
			{/if}
		</Prose>
		<div class="mt-6 flex flex-wrap items-center gap-4">
			<Button href="/" variant="primary" size="lg">Back home</Button>
			<Button href="/play" variant="secondary" size="lg">Read the play guide</Button>
		</div>
	</Section>
</main>
