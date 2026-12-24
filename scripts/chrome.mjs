// Runs headless Chrome for the scripts that need a finished picture.
// Set CHROME if it isn't in the usual place.

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const PATH = process.env.CHROME ?? (process.platform === "win32" ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : "google-chrome");

/** Calls `use` with a function that shows an SVG at a size, and returns a photo of it as WebP. */
export async function withChrome(use) {
  const folder = mkdtempSync(join(tmpdir(), "chrome-")), chrome = spawn(PATH, ["--headless=new", "--no-first-run", "--hide-scrollbars", "--remote-debugging-port=9871", `--user-data-dir=${folder}`, "about:blank"], { stdio: "ignore" });
  try {
    let tab; for (let i = 0; i < 60 && !tab; i++) { try { tab = (await (await fetch("http://127.0.0.1:9871/json")).json()).find((t) => t.type === "page"); } catch { await wait(150); } }
    const socket = new WebSocket(tab.webSocketDebuggerUrl), answers = new Map(); await new Promise((open) => (socket.onopen = open));
    socket.onmessage = ({ data }) => { const { id, result } = JSON.parse(data); answers.get(id)?.(result); };
    let count = 0; const send = (method, params = {}) => new Promise((done) => { answers.set(++count, done); socket.send(JSON.stringify({ id: count, method, params })); });
    const { frameTree } = await send("Page.getFrameTree");
    await use(async (svg, { scale, quality, moment }) => {
      const [, w, h] = svg.match(/width="([\d.]+)" height="([\d.]+)"/).map(Number);
      await send("Emulation.setDeviceMetricsOverride", { width: Math.ceil(w), height: Math.ceil(h), deviceScaleFactor: scale, mobile: false });
      await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
      await send("Page.setDocumentContent", { frameId: frameTree.frame.id, html: `<body style="margin:0;background:none">${svg}` });
      await send("Runtime.evaluate", { awaitPromise: true, expression: `Promise.all([...document.querySelectorAll("image")].map((i) => i.decode?.().catch(() => {})))` });
      if (moment !== undefined) await send("Runtime.evaluate", { expression: `document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ${moment * 1000}; })` });
      await wait(600);
      const { data } = await send("Page.captureScreenshot", { format: "webp", quality, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      return Buffer.from(data, "base64");
    });
  } finally { chrome.kill(); await wait(300); rmSync(folder, { recursive: true, force: true }); }
}
