import { invoke } from "@tauri-apps/api/core";
import type { AppInfo, AuthStatus, LogFile } from "./types";

/**
 * Shown when a failure carries nothing a person can act on.
 *
 * Owned here rather than in each screen: the boundary already decides what a
 * usable failure looks like, and two copies of this line is one too many.
 */
export const UNREADABLE_STATUS = "Could not read provider status.";

/**
 * Ask the host whether each provider has a usable cached token.
 *
 * Credentials never cross this boundary: the sidecar reports a boolean and an
 * expiry timestamp, the host forwards them unchanged, and the shape is the one
 * `contracts/auth_status.json` records. The host deserialises the answer into
 * its own `AuthStatus` before it gets here, so a payload that has drifted from
 * the contract fails at that boundary rather than arriving half-parsed.
 *
 * Failures are normalised into an `Error`. `invoke` rejects with whatever the
 * Rust command returned, and a command declared `Result<T, String>` rejects with
 * a bare string — so a screen that checked `instanceof Error` would silently
 * discard the host's explanation, which is the only text that says what actually
 * went wrong, and show a generic line instead. Normalising once, here, means a
 * screen never has to know how the boundary fails.
 */
export async function getAuthStatus(): Promise<AuthStatus> {
	try {
		return await invoke<AuthStatus>("get_auth_status");
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

export async function beginAuth(provider: string): Promise<void> {
	try {
		await invoke("begin_auth", { provider });
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

export async function getStatusCounts(): Promise<Record<string, number>> {
	try {
		return await invoke<Record<string, number>>("get_status_counts");
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

export async function getSchemaVersion(): Promise<number> {
	try {
		return await invoke<number>("get_schema_version");
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

/**
 * What this build is, and the database file it opened.
 *
 * The version comes from the host's own manifest and the path from the host's
 * own state, so neither is something the screen assembles — the panel a person
 * reads when reporting a problem needs the answer the running build gives.
 */
export async function getAppInfo(): Promise<AppInfo> {
	try {
		return await invoke<AppInfo>("get_app_info");
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

/** The log files the diagnostics screen can open. */
export async function getLogFiles(): Promise<LogFile[]> {
	try {
		return await invoke<LogFile[]>("get_log_files");
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

/**
 * Open one of the paths the host reported as a log.
 *
 * The host checks the path against its own list before opening, so a page
 * cannot turn this into an arbitrary-file opener. The opener plugin's Rust
 * error serialises to a bare string; normalising here is what lets a screen
 * show the host's reason instead of a generic line.
 */
export async function openLogFile(path: string): Promise<void> {
	try {
		await invoke("open_log_file", { path });
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

export async function setLogLevel(level: string): Promise<void> {
	try {
		await invoke("set_log_level", { level });
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

export async function importClientSecret(sourcePath: string): Promise<void> {
	try {
		await invoke("import_client_secret", { sourcePath });
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

export async function startSync(): Promise<number> {
	try {
		return await invoke<number>("start_sync");
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

export async function cancelJob(jid: number): Promise<void> {
	try {
		await invoke("cancel_job", { jid });
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

export async function getMeta(key: string): Promise<string | null> {
	try {
		return await invoke<string | null>("get_meta", { key });
	} catch (reason) {
		throw reason instanceof Error ? reason : new Error(message(reason));
	}
}

/** The text a rejection carries, or the generic line. */
function message(reason: unknown): string {
	return typeof reason === "string" && reason !== "" ? reason : UNREADABLE_STATUS;
}
