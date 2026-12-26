import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createIo } from "src/utils/createIo";
import { expect, test, vi } from "vitest";

test("writes to the process, and loads what stands in a file", async () => {
  const folder = mkdtempSync(path.join(tmpdir(), "gloss-io-"));
  const file = path.join(folder, "gloss.config.mjs");
  const out = vi.spyOn(process.stdout, "write").mockReturnValue(true);
  const err = vi.spyOn(process.stderr, "write").mockReturnValue(true);
  const io = createIo(folder);

  writeFileSync(file, 'export default { source: "en" };');
  io.out("fine");
  io.err("wrong");

  expect(io.folder).toBe(folder);
  expect(out).toHaveBeenCalledWith("fine\n");
  expect(err).toHaveBeenCalledWith("wrong\n");
  expect(await io.load(file)).toMatchObject({ default: { source: "en" } });

  rmSync(folder, { recursive: true });
});
