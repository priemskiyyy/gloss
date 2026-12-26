import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/gloss.ts"],
  format: ["esm"],
  target: "es2022",
  platform: "node",
  // The package is ESM by its type, so its files are plain .js.
  fixedExtension: false,
  dts: true,
  unbundle: true,
  clean: true,
  sourcemap: true,
});
