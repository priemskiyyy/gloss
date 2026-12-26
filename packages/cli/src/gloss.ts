#!/usr/bin/env node
/* v8 ignore file -- this is the process itself, which no test can import. scripts/verify-packages.mjs runs it as an installed command. */
import { registerHooks } from "node:module";
import { createIo } from "src/utils/createIo";
import { createResolve } from "src/utils/createResolve";
import { runCli } from "src/utils/runCli";

const folder = process.cwd();

registerHooks({ resolve: createResolve(folder) });

// An app for phones often does not say that it writes modules. Node finds that out by itself, and talks about it.
process.removeAllListeners("warning");
process.on("warning", (warning) => {
  if (!("code" in warning) || warning.code !== "MODULE_TYPELESS_PACKAGE_JSON") {
    process.stderr.write(`${warning.name}: ${warning.message}\n`);
  }
});

// Whoever reads the output may stop in the middle, as `head` does.
process.stdout.on("error", () => {});

const code = await runCli(process.argv.slice(2), createIo(folder));

// The config may still hold a connection open, so nobody waits for that. Only for the output.
for (const stream of [process.stdout, process.stderr]) {
  await new Promise((resolve) => {
    stream.write("", resolve);
  });
}

process.exit(code);
