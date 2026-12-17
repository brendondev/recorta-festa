import { defineConfig } from "vite";
import { offlineBuild } from "./scripts/offline-build.mjs";

export default defineConfig({
  base: process.env.BASE_PATH || "/",
  plugins: [offlineBuild()],
});
