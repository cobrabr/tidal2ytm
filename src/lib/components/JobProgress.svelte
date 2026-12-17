<script lang="ts">
	import { Button } from "$lib/components/ui/button";
	import { Spinner } from "$lib/components/ui/spinner";
	import type { Progress } from "../jobs";

	interface Props {
		progress: Progress;
		onCancel?: () => void;
	}

	let { progress, onCancel }: Props = $props();
</script>

<div role="status" data-state={progress.state}>
	<div class="line">
		{#if progress.state === "running" || progress.state === "cancelling"}
			<!-- Decoration: the row is already a live region, so the icon stays
			     out of the accessibility tree. -->
			<Spinner aria-hidden="true" />
		{/if}
		<span
			class="state"
			style:color={progress.state === "running" || progress.state === "done"
				? "var(--ok)"
				: progress.state === "cancelling"
					? "var(--warn)"
					: "var(--bad)"}>{progress.state}</span
		>
		<span class="count"
			>{progress.done}{#if progress.total !== null}
				/ {progress.total}{/if}</span
		>
		{#if progress.state === "running"}
			<Button variant="outline" size="sm" onclick={() => onCancel?.()}>stop</Button>
		{:else if progress.state === "cancelling"}
			<Button variant="outline" size="sm" disabled>stopping</Button>
		{/if}
	</div>
	<!-- No bar: no denominator exists before the walk ends (Tidal's favourites
	     endpoint reports no count, and the count it can report includes tracks
	     it will not hand back), so a bar could only ever appear already full.
	     The count in the row is the honest measure, and the spinner carries
	     the running state. -->
</div>

<style>
	.line {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
</style>
