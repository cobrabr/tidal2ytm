import { mount } from "svelte";
import App from "./App.svelte";
import { uiLog } from "./lib/ui-log";
import "./styles/app.css";

const target = document.getElementById("app");
if (!target) {
	throw new Error("index.html is missing the #app mount point");
}

/* A first run must leave a file the diagnostics panel can open. The write is
   fire-and-forget: uiLog swallows its own failures, and the app mounts now. */
void uiLog("info", "UI started");

export default mount(App, { target });
