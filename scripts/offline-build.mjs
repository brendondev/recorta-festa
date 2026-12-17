import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

export function offlineBuild() {
  let outDir;
  return {
    name: "recorta-offline",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const files = [];
      async function walk(dir, prefix = "") {
        for (const item of await readdir(dir, { withFileTypes: true })) {
          if (item.name.startsWith(".")) continue;
          const relative = prefix + item.name;
          if (item.isDirectory())
            await walk(path.join(dir, item.name), relative + "/");
          else if (relative !== "sw.js" && !relative.endsWith(".map"))
            files.push(relative);
        }
      }
      await walk(outDir);
      files.sort();
      const hash = createHash("sha256");
      for (const file of files) {
        hash.update(file);
        hash.update(await readFile(path.join(outDir, file)));
      }
      const precache = ["./", ...files.filter((file) => file !== "index.html")];
      const workerPath = path.join(outDir, "sw.js");
      const worker = await readFile(workerPath, "utf8");
      hash.update(worker);
      await writeFile(
        workerPath,
        worker
          .replace("self.__PRECACHE_ASSETS__", JSON.stringify(precache))
          .replace(
            "self.__BUILD_VERSION__",
            JSON.stringify(hash.digest("hex").slice(0, 16)),
          ),
      );
    },
  };
}
