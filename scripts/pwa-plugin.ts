import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Plugin } from "vite";

// Image/PDF OCR needs the network anyway, so its large PDF chunks are not precached.
const ONLINE_ONLY = /^assets\/pdf[.-]/;

/** Writes dist/sw.js, which precaches the built app for offline use. */
export function offlinePwa(): Plugin {
  let outDir = "";
  return {
    name: "auralis-offline-pwa",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    // Runs after public/ has been copied, so icons, fonts and licenses are included.
    async closeBundle() {
      const files = (await readdir(outDir, { recursive: true, withFileTypes: true }))
        .filter((entry) => entry.isFile())
        .map((entry) =>
          path
            .relative(outDir, path.join(entry.parentPath, entry.name))
            .split(path.sep)
            .join("/"),
        )
        .filter((file) => file !== "sw.js" && !ONLINE_ONLY.test(file))
        .sort();

      const template = await readFile(new URL("./sw-template.js", import.meta.url), "utf8");
      const hash = createHash("sha256").update(template);
      for (const file of files)
        hash.update(file).update(await readFile(path.join(outDir, file)));

      await writeFile(
        path.join(outDir, "sw.js"),
        `const VERSION = "${hash.digest("hex").slice(0, 12)}";\n` +
          `const FILES = ${JSON.stringify(files)};\n${template}`,
      );
    },
  };
}
