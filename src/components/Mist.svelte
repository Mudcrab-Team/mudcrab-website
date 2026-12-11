<script lang="ts">
	import { ambient } from '#lib/motion.ts';
</script>

<!-- Slow-drifting low mist, purely decorative -->
<div
	use:ambient
	class="mist pointer-events-none absolute inset-x-0 bottom-0 h-3/5 overflow-hidden"
	aria-hidden="true"
>
	<span></span>
</div>

<style>
	span {
		position: absolute;
		bottom: -30%;
		left: -25%;
		width: 150%;
		height: 90%;
		background:
			radial-gradient(ellipse 30% 40% at 25% 60%, rgb(150 184 208 / 0.46), transparent 70%),
			radial-gradient(ellipse 36% 34% at 62% 72%, rgb(150 184 208 / 0.4), transparent 70%),
			radial-gradient(ellipse 24% 30% at 85% 50%, rgb(120 160 190 / 0.32), transparent 70%);
	}
</style>
