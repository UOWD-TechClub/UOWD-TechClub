// Loads the fonts and sprites from src/ for the Node build scripts.

import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../", import.meta.url));

const json = (path) => JSON.parse(readFileSync(root + path, "utf8"));

export const fonts = {
  head: json("src/fonts/chakra-petch.json"),
  mono: json("src/fonts/jetbrains-mono.json"),
};

export const art = {};
for (const file of readdirSync(`${root}src/art`)) {
  if (!file.endsWith(".png")) continue;
  const png = readFileSync(`${root}src/art/${file}`);
  // A PNG keeps its size in the first header block.
  art[file.slice(0, -4)] = {
    w: png.readUInt32BE(16),
    h: png.readUInt32BE(20),
    src: `data:image/png;base64,${png.toString("base64")}`,
  };
}
