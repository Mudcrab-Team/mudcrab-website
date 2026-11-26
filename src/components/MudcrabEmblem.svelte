<script lang="ts">
	interface Props {
		size?: string | number;
		title?: string;
		class?: string;
	}

	let { size = '1em', title, class: className = '' }: Props = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 64 64"
	width={size}
	height={size}
	class={className}
	fill="none"
	stroke="currentColor"
	stroke-width="1.5"
	stroke-linecap="square"
	stroke-linejoin="miter"
	role={title ? 'img' : undefined}
	aria-hidden={title ? undefined : 'true'}
>
	{#if title}<title>{title}</title>{/if}

	<!-- carapace: angular faceted oval -->
	<path d="M32 22 L40 24 L45 31 L43 41 L36 47 H28 L21 41 L19 31 L24 24 Z" />
	<!-- carapace ridges -->
	<path d="M32 27 V43 M26 33 L32 36 L38 33" opacity="0.55" />

	<!-- eyestalks -->
	<path d="M29 23 L27 17 M35 23 L37 17" />
	<circle cx="27" cy="16" r="1.4" fill="currentColor" stroke="none" />
	<circle cx="37" cy="16" r="1.4" fill="currentColor" stroke="none" />

	<!-- left claw arm + pincer -->
	<path d="M22 27 L15 23 L11 14" />
	<path d="M11 14 L6 8 L10 18 L14 20 Z" />
	<path d="M11 14 L15 6 L14 17" />
	<!-- right claw arm + pincer -->
	<path d="M42 27 L49 23 L53 14" />
	<path d="M53 14 L58 8 L54 18 L50 20 Z" />
	<path d="M53 14 L49 6 L50 17" />

	<!-- legs: 3 per side -->
	<path d="M20 33 L12 31 L6 36" />
	<path d="M20 38 L11 40 L7 47" />
	<path d="M24 43 L17 49 L15 57" />
	<path d="M44 33 L52 31 L58 36" />
	<path d="M44 38 L53 40 L57 47" />
	<path d="M40 43 L47 49 L49 57" />

	<!-- node dots: joints and tips -->
	<g fill="currentColor" stroke="none">
		<circle cx="6" cy="8" r="1.4" />
		<circle cx="15" cy="6" r="1.4" />
		<circle cx="58" cy="8" r="1.4" />
		<circle cx="49" cy="6" r="1.4" />
		<circle cx="11" cy="14" r="1.2" />
		<circle cx="53" cy="14" r="1.2" />
		<circle cx="12" cy="31" r="1.2" />
		<circle cx="11" cy="40" r="1.2" />
		<circle cx="17" cy="49" r="1.2" />
		<circle cx="52" cy="31" r="1.2" />
		<circle cx="53" cy="40" r="1.2" />
		<circle cx="47" cy="49" r="1.2" />
		<circle cx="6" cy="36" r="1" />
		<circle cx="7" cy="47" r="1" />
		<circle cx="15" cy="57" r="1" />
		<circle cx="58" cy="36" r="1" />
		<circle cx="57" cy="47" r="1" />
		<circle cx="49" cy="57" r="1" />
	</g>
</svg>
