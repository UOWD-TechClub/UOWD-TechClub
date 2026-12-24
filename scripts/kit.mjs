// Loads the fonts and sprites from src/ for the Node build scripts.

import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../", import.meta.url));

const json = (path) => JSON.parse(readFileSync(root + path, "utf8"));

export const fonts = {
  head: json("src/fonts/chakra-petch.json"),
  mono: json("src/fonts/jetbrains-mono.json"),
  sign: json("src/fonts/source-serif.json"),
};

/** Size, underside and loose parts of each team's island. */
export const isles = json("src/isles.json");
/** The same for the bigger scenes. */
export const scenes = json("src/scenes.json");

export const art = {};
for (const file of readdirSync(`${root}src/art`)) {
  const [, name, type] = file.match(/^(.+)\.(png|webp)$/) ?? [];
  if (!name) continue;
  const data = readFileSync(`${root}src/art/${file}`);
  // Every format keeps the picture's size at a fixed spot in its header.
  const lossless = data.toString("latin1", 12, 16) === "VP8L", bits = lossless && data.readUInt32LE(21);
  const size = type === "png" ? [data.readUInt32BE(16), data.readUInt32BE(20)] : lossless ? [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1] : [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1];
  art[name] = { w: size[0], h: size[1], src: `data:image/${type};base64,${data.toString("base64")}` };
}
