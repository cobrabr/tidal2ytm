import { describe, expect, it, vi, beforeEach } from "vitest";
import { uiLog, UI_LOG_PATH } from "./ui-log";

vi.mock("@tauri-apps/plugin-fs", () => ({
	writeTextFile: vi.fn(),
	stat: vi.fn(),
	remove: vi.fn(),
	rename: vi.fn(),
	mkdir: vi.fn(),
	BaseDirectory: { AppData: 1 },
}));

import * as fs from "@tauri-apps/plugin-fs";

const stat = vi.mocked(fs.stat);
const writeTextFile = vi.mocked(fs.writeTextFile);
const mkdir = vi.mocked(fs.mkdir);

beforeEach(() => {
	vi.clearAllMocks();
	stat.mockRejectedValue(new Error("not found"));
	mkdir.mockResolvedValue(undefined);
	writeTextFile.mockResolvedValue(undefined);
});

describe("uiLog", () => {
	it("exports the log path the host lists and opens", () => {
		expect(UI_LOG_PATH).toBe("logs/ui.log");
	});

	// The first write creates the file the diagnostics panel offers to open.
	// Without the directory, a first run reports a path that does not exist.
	it("creates the log directory before the first write", async () => {
		await uiLog("info", "hello");

		expect(mkdir).toHaveBeenCalledWith("logs", { baseDir: 1, recursive: true });
		expect(writeTextFile).toHaveBeenCalledWith("logs/ui.log", expect.stringContaining("hello"), {
			baseDir: 1,
			append: true,
		});
	});

	// A full disk must not stop the UI from starting.
	it("does not reject when the file cannot be written", async () => {
		writeTextFile.mockRejectedValue(new Error("disk full"));

		await expect(uiLog("info", "hello")).resolves.toBeUndefined();
	});
});
