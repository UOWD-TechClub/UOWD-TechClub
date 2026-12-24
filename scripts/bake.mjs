// Paints the parts of the campus that never move into one picture, at twice the
// size it is shown. The building has well over a thousand surfaces, and a weak
// device shouldn't have to draw them all on every tick.
//
// Run after changing building.mjs or the ground in campus.mjs, then build:
//   node scripts/bake.mjs && node scripts/build.mjs
// Needs Chrome. Set CHROME if it isn't in the usual place.

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { campusStill } from "./campus.mjs";
import { root } from "./kit.mjs";

const wait = (ms) => new Promise((done) => setTimeout(done, ms)), folder = mkdtempSync(join(tmpdir(), "bake-"));
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--no-first-run", "--hide-scrollbars", "--remote-debugging-port=9871", `--user-data-dir=${folder}`, "about:blank"], { stdio: "ignore" });
try {
  let tab; for (let i = 0; i < 60 && !tab; i++) { try { tab = (await (await fetch("http://127.0.0.1:9871/json")).json()).find((t) => t.type === "page"); } catch { await wait(150); } }
  const socket = new WebSocket(tab.webSocketDebuggerUrl), answers = new Map(); await new Promise((open) => (socket.onopen = open));
  socket.onmessage = ({ data }) => { const { id, result } = JSON.parse(data); answers.get(id)?.(result); };
  let count = 0; const send = (method, params = {}) => new Promise((done) => { answers.set(++count, done); socket.send(JSON.stringify({ id: count, method, params })); });
  const still = campusStill(), [, w, h] = still.match(/width="([\d.]+)" height="([\d.]+)"/).map(Number);
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: false });
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  const { frameTree } = await send("Page.getFrameTree"); await send("Page.setDocumentContent", { frameId: frameTree.frame.id, html: `<body style="margin:0;background:none">${still}` }); await wait(600);
  const { data } = await send("Page.captureScreenshot", { format: "webp", quality: 100 }); writeFileSync(process.argv[2] ?? `${root}src/art/campus-still.webp`, Buffer.from(data, "base64")); console.log("baked", w, "x", h);
} finally { chrome.kill(); await wait(300); rmSync(folder, { recursive: true, force: true }); }
