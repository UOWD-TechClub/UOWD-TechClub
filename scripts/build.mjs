// Writes the README's pictures into assets/. Run: node scripts/build.mjs

import { mkdirSync, writeFileSync } from "node:fs";
import { FRESH, renderScene } from "../game/scene.mjs";
import { art, fonts, root } from "./kit.mjs";

const kit = { art, fonts };
mkdirSync(`${root}assets`, { recursive: true });

const save = (name, picture) => {
  writeFileSync(`${root}assets/${name}.svg`, picture);
  console.log(`${name}.svg`, `${Math.round(picture.length / 1024)} KB`);
};

save("hq", renderScene(FRESH, kit));
