import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { offlineBuild } from "../scripts/offline-build.mjs";

test("offline build includes lazy chunks and changes cache version when content changes", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "recorta-offline-"));
  const template =
    "const files = self.__PRECACHE_ASSETS__; const version = self.__BUILD_VERSION__;";
  try {
    await mkdir(path.join(root, "dist", "assets"), { recursive: true });
    await writeFile(
      path.join(root, "dist", "index.html"),
      "<html>50 cm</html>",
    );
    await writeFile(
      path.join(root, "dist", "assets", "pdf-lazy.js"),
      "export const pdf = true;",
    );
    const run = async () => {
      await writeFile(path.join(root, "dist", "sw.js"), template);
      const plugin = offlineBuild();
      plugin.configResolved({ root, build: { outDir: "dist" } });
      await plugin.closeBundle();
      return readFile(path.join(root, "dist", "sw.js"), "utf8");
    };
    const first = await run();
    assert.ok(first.includes('"./"'));
    assert.ok(first.includes("assets/pdf-lazy.js"));
    assert.ok(!first.includes("__PRECACHE_ASSETS__"));
    assert.equal(await run(), first);
    await writeFile(
      path.join(root, "dist", "index.html"),
      "<html>New version</html>",
    );
    assert.notEqual(await run(), first);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
