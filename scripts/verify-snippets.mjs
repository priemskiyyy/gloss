import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import ts from "typescript";
import { startVitest } from "vitest/node";
import { packages, workspace } from "./packages.mjs";

// Compiles every `ts` and `tsx` fence of the READMEs and the documentation against the built packages, so an example cannot drift from the API it shows.
//
// What imports Vitest or calls `testGlossAdapter` is a test, and has to pass.
//
// A file is one application. A fence whose first line is `// src/gloss.ts` is that module for the other fences. `expect-error=TS2322` after the language requires that error.

const output = path.join(workspace, ".artifacts", "snippets");

// The files of the languages in every one of these applications, once they are translated.
const LANGUAGES = {
  "uk.json": { "Your cart": "Ваш кошик" },
  "de.json": { "Your cart": "Dein Warenkorb" },
  "en.json": {
    "{{count}} days_one": "{{count}} day",
    "{{count}} days_other": "{{count}} days",
  },
  "languages.json": {
    uk: { en: "Ukrainian", uk: "Українська" },
    de: { en: "German", de: "Deutsch" },
    en: { en: "English" },
  },
};

const FENCE = /^```(tsx?)(?: (.*))?$/;
// Any fence, also in a quote and in a list.
const OPENING = /^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)*(?:`{3,}|~{3,})([^`~]*)$/;
const CLOSING = /^[\s>]*(?:`{3,}|~{3,})\s*$/;
// What looks like code to a reader, or does not say what it is.
const UNREAD = /^\W*(?:(?:[cm]?[jt]sx?|typescript|javascript)\b|$)/i;

// The Gloss of an application whose page shows only its components.
const GLOSS = `import type { Source } from "@priemskiyyy/gloss";

declare module "@priemskiyyy/gloss-react" {
  interface Register {
    gloss: Source<"icu", false, "en" | "uk" | "de">;
  }
}
`;

const failures = [];
let checked = 0;

const listMarkdown = (directory) =>
  readdirSync(path.join(workspace, directory), {
    recursive: true,
    withFileTypes: true,
  }).flatMap(({ name, parentPath }) => {
    if (!name.endsWith(".md") || parentPath.includes("node_modules")) {
      return [];
    }

    return [path.relative(workspace, path.join(parentPath, name))];
  });

const readFences = (file) => {
  const fences = [];
  let open = null;

  for (const [index, text] of readFileSync(path.join(workspace, file), "utf8")
    .split("\n")
    .entries()) {
    if (open !== null && !CLOSING.test(text)) {
      open.body.push(text);
      continue;
    }

    if (open !== null) {
      fences.push(...(open.extension === undefined ? [] : [open]));
      open = null;
      continue;
    }

    const [opening, language] = text.match(OPENING) ?? [];

    if (opening === undefined) {
      continue;
    }

    const [, extension, properties = ""] = text.match(FENCE) ?? [];

    open = { file, line: index + 1, extension, properties, body: [] };

    if (extension === undefined && UNREAD.test(language)) {
      failures.push(
        `${file}:${index + 1}: write this fence as \`\`\`ts or \`\`\`tsx at the start of the line, or name its language, or nobody checks it`,
      );
    }
  }

  return fences;
};

rmSync(output, { recursive: true, force: true });

const options = ts.convertCompilerOptionsFromJson(
  {
    target: "ES2022",
    lib: ["ES2022", "DOM", "DOM.Iterable"],
    module: "ESNext",
    moduleResolution: "Bundler",
    jsx: "react-jsx",
    strict: true,
    noUncheckedIndexedAccess: true,
    exactOptionalPropertyTypes: true,
    skipLibCheck: true,
    noEmit: true,
    // Node reads a config, and wants the ending.
    allowImportingTsExtensions: true,
    resolveJsonModule: true,
    types: ["node"],
  },
  workspace,
).options;

const paths = Object.fromEntries(
  packages.flatMap(({ directory, manifest }) =>
    Object.entries(manifest.exports).map(([entry, { types }]) => [
      path.posix.join(manifest.name, entry),
      [path.join(workspace, directory, types)],
    ]),
  ),
);

const files = [
  "README.md",
  ...listMarkdown("docs"),
  ...packages.flatMap(({ directory }) => listMarkdown(directory)),
];

for (const file of files) {
  const directory = path.join(output, file.replace(/\W+/g, "_"));
  const fences = readFences(file);
  const written = new Set();

  if (fences.length === 0) {
    continue;
  }

  for (const fence of fences) {
    const [, name] = fence.body[0]?.match(/^\/\/ (src\/[\w/.-]+)$/) ?? [];

    const isTest = fence.body.some((text) =>
      /from "vitest"|testGlossAdapter\(/.test(text),
    );

    const own = isTest ? `src/line${fence.line}.test` : `line${fence.line}`;

    fence.path = path.join(directory, name ?? `${own}.${fence.extension}`);

    if (written.has(fence.path)) {
      failures.push(`${file}:${fence.line}: a second fence is ${name} too`);
    }

    written.add(fence.path);
    mkdirSync(path.dirname(fence.path), { recursive: true });
    writeFileSync(fence.path, `${fence.body.join("\n")}\nexport {};\n`);
  }

  mkdirSync(path.join(directory, "src/languages"), { recursive: true });

  for (const [name, catalog] of Object.entries(LANGUAGES)) {
    writeFileSync(
      path.join(directory, "src/languages", name),
      JSON.stringify(catalog),
    );
  }

  const given = path.join(directory, "given.ts");

  const isRegistered = fences.some(({ body }) =>
    body.some((line) => line.includes("interface Register")),
  );

  writeFileSync(given, isRegistered ? "export {};\n" : GLOSS);
  written.add(given);

  const program = ts.createProgram({
    rootNames: [given, ...fences.map((fence) => fence.path)],
    options: {
      ...options,
      paths: { ...paths, "src/*": [path.join(directory, "src/*")] },
    },
  });

  const diagnostics = ts.getPreEmitDiagnostics(program);

  for (const { file: source, messageText } of diagnostics) {
    if (!written.has(source?.fileName)) {
      failures.push(
        `${source?.fileName ?? file}: ${ts.flattenDiagnosticMessageText(messageText, "\n")}`,
      );
    }
  }

  for (const fence of fences) {
    const own = diagnostics.filter(
      (diagnostic) => diagnostic.file?.fileName === fence.path,
    );

    const codes = own.map(({ code }) => `TS${code}`);
    const [, expected] = fence.properties.match(/expect-error=(TS\d+)/) ?? [];

    checked += 1;

    if (expected !== undefined && codes.join() !== expected) {
      failures.push(
        `${file}:${fence.line}: expected ${expected}, got ${codes.join(", ") || "no error"}`,
      );
    }

    for (const { start, file: source, messageText, code } of own) {
      if (expected === `TS${code}`) {
        continue;
      }

      const { line } = source.getLineAndCharacterOfPosition(start ?? 0);

      failures.push(
        `${file}:${fence.line + line + 1}: TS${code} ${ts.flattenDiagnosticMessageText(messageText, "\n")}`,
      );
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

const vitest = await startVitest("test", [], {
  root: workspace,
  watch: false,
  include: [".artifacts/snippets/**/*.test.{ts,tsx}"],
  environment: "jsdom",
  reporters: ["dot"],
  silent: true,
});

const tests = vitest.state.getFiles();
const isGreen = tests.every(({ result }) => result?.state === "pass");

await vitest.close();

if (!isGreen || tests.length === 0) {
  console.error("A test in the documentation fails, or none was found.");
  process.exit(1);
}

console.log(
  `${checked} snippets in ${files.length} files compile, none is skipped, and the tests in ${tests.length} of them pass.`,
);
