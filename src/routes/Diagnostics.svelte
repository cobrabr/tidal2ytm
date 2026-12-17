<script lang="ts">
	import { onMount } from "svelte";
	import { Button } from "$lib/components/ui/button";
	import * as Select from "$lib/components/ui/select";
	import Panel from "../lib/components/Panel.svelte";
	import ProviderAuthRow from "../lib/components/ProviderAuthRow.svelte";
	import {
		UNREADABLE_STATUS,
		getAppInfo,
		getAuthStatus,
		getLogFiles,
		getMeta,
		getSchemaVersion,
		getStatusCounts,
		openLogFile,
		setLogLevel,
	} from "../lib/ipc";
	import { importClientSecretFile, startSignIn } from "../lib/auth-actions";
	import { formatBytes } from "../lib/format";
	import { planTotal } from "../lib/plan-status";
	import { providerDetail } from "../lib/provider-state";
	import type { AuthStatus as AuthStatusData, LogFile } from "../lib/types";

	/**
	 * The levels the host accepts, quietest first.
	 *
	 * The value is what goes over the wire and the label is what a person
	 * reads. One list owns both, so the screen cannot offer a level the host
	 * would refuse.
	 */
	const LEVELS = [
		{ value: "OFF", label: "Off" },
		{ value: "ERROR", label: "Error" },
		{ value: "WARN", label: "Warn" },
		{ value: "INFO", label: "Info" },
		{ value: "DEBUG", label: "Debug" },
	];

	/** An action failure with no better explanation. Distinct from a status
	 * read failure: one says the screen cannot load, the other that a button
	 * did not work, and collapsing them hides which control to retry. */
	const ACTION_FAILED = "That action did not work.";

	let status = $state<AuthStatusData | null>(null);
	let loadFailure = $state<string | null>(null);
	let actionError = $state<string | null>(null);
	let loading = $state(true);
	let signingIn = $state<string | null>(null);

	let logLevel = $state("INFO");
	let schemaVersion = $state<number | null>(null);
	let statusCounts = $state<Record<string, number> | null>(null);
	let databasePath = $state<string | null>(null);
	let logs = $state<LogFile[]>([]);

	/** How many tracks the plan holds, whatever statuses they are in. */
	let trackCount = $derived(statusCounts === null ? null : planTotal(statusCounts));

	onMount(async () => {
		try {
			status = await getAuthStatus();
		} catch (e) {
			loadFailure = e instanceof Error ? e.message : UNREADABLE_STATUS;
		} finally {
			loading = false;
		}

		try {
			databasePath = (await getAppInfo()).database_path;
		} catch {
			// ignore
		}

		try {
			schemaVersion = await getSchemaVersion();
		} catch {
			// ignore
		}

		try {
			statusCounts = await getStatusCounts();
		} catch {
			// ignore
		}

		try {
			logs = await getLogFiles();
		} catch {
			// ignore
		}

		// The host owns the setting and applies it at startup. A screen that
		// started at INFO on every mount would report the choice it just made
		// as lost, so read the value back rather than keeping a local copy.
		try {
			const stored = await getMeta("log_level");
			if (stored !== null && LEVELS.some((level) => level.value === stored)) {
				logLevel = stored;
			}
		} catch {
			// ignore
		}
	});

	/** Show an action's failure beside the action, keeping the screen usable. */
	function reportAction(e: unknown) {
		actionError = e instanceof Error ? e.message : typeof e === "string" && e !== "" ? e : ACTION_FAILED;
	}

	async function signIn(provider: string) {
		signingIn = provider;
		try {
			status = await startSignIn(provider);
			actionError = null;
		} catch (e) {
			reportAction(e);
		} finally {
			signingIn = null;
		}
	}

	async function importSecret() {
		try {
			const next = await importClientSecretFile();
			if (next !== null) {
				status = next;
				actionError = null;
			}
		} catch (e) {
			reportAction(e);
		}
	}

	async function changeLevel(level: string) {
		try {
			await setLogLevel(level);
			actionError = null;
		} catch (e) {
			reportAction(e);
		}
	}

	/**
	 * Open one log file. The host refuses paths it did not report and files
	 * that do not exist yet, so neither failure reaches the OS as a pop-up.
	 */
	async function openLog(path: string) {
		try {
			await openLogFile(path);
			actionError = null;
		} catch (e) {
			reportAction(e);
		}
	}
</script>

<section class="flex flex-col gap-4">
	<h1 class="text-lg font-semibold">Diagnostics</h1>

	{#if loading}
		<p class="text-text-faint">Loading…</p>
	{:else if loadFailure !== null}
		<p class="text-state-bad" role="alert">{loadFailure}</p>
	{:else if status !== null}
		{#if actionError !== null}
			<p class="text-state-bad" role="alert">{actionError}</p>
		{/if}

		<Panel label="Authentication">
			<div class="flex flex-col divide-y divide-surface-subtle">
				<ProviderAuthRow
					label="Tidal"
					state={status.tidal}
					detail={providerDetail(status.tidal)}
					busy={signingIn !== null}
					onAction={() => signIn("tidal")}
				/>
				<ProviderAuthRow
					label="YouTube Music"
					state={status.ytm}
					detail={providerDetail(status.ytm)}
					busy={signingIn !== null}
					disabled={!status.ytm.has_client_secret}
					onAction={() => signIn("ytm")}
				/>
			</div>
			{#if !status.ytm.has_client_secret}
				<div class="pt-3">
					<Button variant="outline" disabled={signingIn !== null} onclick={importSecret}>Import client secret</Button>
				</div>
			{/if}
		</Panel>

		<Panel label="Log level">
			<div class="flex flex-col items-start gap-2">
				<Select.Root type="single" items={LEVELS} bind:value={logLevel} onValueChange={changeLevel}>
					<Select.Trigger>
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each LEVELS as level (level.value)}
							<Select.Item value={level.value} label={level.label}>{level.label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
				<p class="text-text-faint text-xs">Full detail applies now. Transfers use it on next launch.</p>
			</div>
		</Panel>

		<Panel label="Storage">
			<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
				<span class="text-text-primary">Library database</span>
				{#if databasePath !== null}
					<span class="text-text-muted font-mono text-xs break-all">{databasePath}</span>
				{/if}
				<span class="ml-auto flex items-baseline gap-3 text-text-muted text-xs">
					{#if schemaVersion !== null}
						<span>schema <span class="font-mono tabular-nums">{schemaVersion}</span></span>
					{/if}
					{#if trackCount !== null}
						<span><span class="tabular-nums">{trackCount}</span> tracks</span>
					{/if}
				</span>
			</div>
		</Panel>

		<Panel label="Logs">
			{#if logs.length === 0}
				<p class="text-text-muted text-xs">No logs to show.</p>
			{:else}
				<div class="flex flex-col divide-y divide-surface-subtle">
					{#each logs as log (log.path)}
						<div class="flex items-center gap-3 py-1.5">
							<span class="text-text-muted font-mono text-xs break-all">{log.path}</span>
							<span class="ml-auto flex items-center gap-3">
								{#if !log.is_dir}
									<span class="text-text-muted font-mono text-xs tabular-nums">{formatBytes(log.bytes)}</span>
								{/if}
								<Button variant="outline" onclick={() => openLog(log.path)}>Open</Button>
							</span>
						</div>
					{/each}
				</div>
			{/if}
		</Panel>
	{/if}
</section>
