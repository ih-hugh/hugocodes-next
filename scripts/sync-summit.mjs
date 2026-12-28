// Keep the animation and its native-pixel artwork together, just like the studio player.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const check = process.argv.includes("--check");
const repo = process.argv.slice(2).find((arg) => arg !== "--check");
const studio = resolve(repo ?? join(root, "../BytFrontier"), "apps/bytfrontier-web");

function sync(from, to) {
  const source = readFileSync(join(studio, from));
  const destination = join(root, to);
  if (check) {
    if (!source.equals(readFileSync(destination))) {
      console.error(`Out of sync: ${to}`);
      process.exitCode = 1;
    }
    return;
  }
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, source);
}

for (const file of ["landscape.ts", "reflections.ts", "summit.ts", "trees.ts"]) {
  sync(`src/components/studio/${file}`, `lib/summit/${file}`);
}
for (const file of ["summit.webp", "summit-motion.webp", "trees.webp"]) {
  sync(`public/studio/${file}`, `public/studio/${file}`);
}
