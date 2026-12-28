import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "tsdown";
import ts from "typescript";
import { packages, workspace } from "./packages.mjs";

// Builds and packs every package as it would be published, installs the tarballs into an empty app, and uses them there: the command, the types, and a page of a server.

// What RELEASING.md publishes. It is what was installed here, and not built again.
const release = path.join(workspace, ".artifacts/release");
const consumer = mkdtempSync(path.join(tmpdir(), "gloss-consumer-"));
const CORE = "@priemskiyyy/gloss";

// The most that Gloss may cost an app, in bytes. Raise it on purpose, not by accident.
const LARGEST = { app: 7_650, lingui: 12_000 };

const run = (command, args, cwd = consumer) => {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    throw new Error(
      `${command} ${args.join(" ")} failed:\n${error.stdout}\n${error.stderr}`,
      { cause: error },
    );
  }
};

const FORBIDDEN = [ts.SyntaxKind.AnyKeyword, ts.SyntaxKind.ReadonlyKeyword];

const verifyDeclaration = (file) => {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
  );

  const visit = (node) => {
    // `-readonly` takes one away.
    if (ts.isMappedTypeNode(node)) {
      assert(
        node.readonlyToken === undefined ||
          node.readonlyToken.kind === ts.SyntaxKind.MinusToken,
        `${file} adds readonly`,
      );
    }

    assert(
      !FORBIDDEN.includes(node.kind),
      `${file} exposes ${ts.SyntaxKind[node.kind]}`,
    );
    ts.forEachChild(node, visit);
  };

  visit(source);
};

const listImports = (text) =>
  [...text.matchAll(/(?:from|import)\s*\(?["']([^."'][^"']*)["']/g)].map(
    ([, name]) => name,
  );

const pack = ({ directory, manifest }) => {
  const root = path.join(workspace, directory);

  run("pnpm", ["exec", "publint", "--strict", directory], workspace);

  const folder = path.join(release, manifest.name);

  mkdirSync(folder, { recursive: true });

  // pnpm, as npm would leave "workspace:*" in it.
  const packed = JSON.parse(
    run("pnpm", ["pack", "--json", "--pack-destination", folder], root),
  );

  const files = packed.files.map((file) => file.path);

  const required = [
    "README.md",
    "LICENSE",
    "dist/index.js",
    "dist/index.d.ts",
    ...Object.values(manifest.bin ?? {}).map(path.normalize),
    // The core promises a skill for agents.
    ...(manifest.name === CORE ? ["skills/write-a-text/SKILL.md"] : []),
  ];

  for (const file of required) {
    assert(files.includes(file), `${manifest.name} ships no ${file}`);
  }

  assert.deepEqual(
    files.filter((file) => /^src\/|\.(?:test|fixture|contracts)\./.test(file)),
    [],
    `${manifest.name} ships files that nobody needs`,
  );

  assert(
    manifest.scripts?.["lint:typescript"] !== undefined,
    `${manifest.name} has no lint:typescript, so nobody checks its types`,
  );

  const allowed = [
    ...Object.keys(manifest.dependencies ?? {}),
    ...Object.keys(manifest.peerDependencies ?? {}),
  ];

  for (const file of readdirSync(path.join(root, "dist"), {
    recursive: true,
  })) {
    const source = path.join(root, "dist", file);

    if (!/\.(?:js|d\.ts)$/.test(file)) {
      continue;
    }

    const text = readFileSync(source, "utf8");

    assert(!/from\s+["']src\//.test(text), `${file} kept the src alias`);

    // ESLint reads the sources. This is what somebody really installs, with everything that a build may add.
    for (const name of listImports(text)) {
      assert(
        name.startsWith("node:") ||
          allowed.some((one) => name === one || name.startsWith(`${one}/`)),
        `${manifest.name} takes ${name} in ${file}, and does not say so in its package.json`,
      );
      assert(
        manifest.name !== CORE || file.startsWith("testing"),
        `${file} needs ${name}, and the core needs nothing`,
      );
    }

    if (file.endsWith(".d.ts")) {
      verifyDeclaration(source);
    }
  }

  const tarball = path.resolve(root, packed.filename);
  const sum = createHash("sha256").update(readFileSync(tarball));

  writeFileSync(
    path.join(folder, "SHA256SUMS"),
    `${sum.digest("hex")}  ${path.basename(tarball)}\n`,
  );

  return tarball;
};

const gloss = (...given) => {
  const { status, stdout, stderr } = spawnSync(
    "node_modules/.bin/gloss",
    given,
    { cwd: consumer, encoding: "utf8", timeout: 60_000 },
  );

  // Nothing else may stand there, such as a warning of Node about TypeScript.
  assert.equal(stderr, "", `gloss ${given.join(" ")}`);

  return { status, lines: stdout.trimEnd().split("\n") };
};

const expectPage = () => {
  // Versions of ICU do not agree on "12,50 €" and "12,50 EUR".
  const price = (language) =>
    new Intl.NumberFormat(language, {
      style: "currency",
      currency: "EUR",
    }).format(12.5);

  assert.deepEqual(run("node", ["build/src/app.js"]).trimEnd().split("\n"), [
    `<main lang="uk" dir="ltr" title="Українська"><h1>Привіт, Ada</h1><p>3 дні, ${price("uk")}</p><p>Прочитайте <a href="/terms">умови</a></p></main>`,
    `<main lang="en" dir="ltr" title="English"><h1>Hello Ada</h1><p>3 days, ${price("en")}</p><p>Read the <a href="/terms">terms</a></p></main>`,
    "1 Tag",
  ]);
};

/** What an app downloads for this, minified and compressed, without the packages in `external`. */
const measure = async (entry, external) => {
  const { bundles } = await build({
    config: false,
    cwd: consumer,
    entry: { measured: entry },
    platform: "neutral",
    minify: true,
    dts: false,
    write: false,
    clean: false,
    logLevel: "error",
    inputOptions: { resolve: { mainFields: ["module", "main"] } },
    deps: { neverBundle: external, alwaysBundle: [/./] },
  });

  return gzipSync(
    bundles
      .flatMap(({ chunks }) => chunks.map(({ code = "" }) => code))
      .join(""),
  ).byteLength;
};

try {
  rmSync(release, { recursive: true, force: true });
  run("pnpm", ["build"], workspace);

  const tarballs = packages.map(pack);

  writeFileSync(
    path.join(consumer, "package.json"),
    JSON.stringify({ name: "consumer", private: true, type: "module" }),
  );

  // What an app brings along itself, and what the command needs. From this workspace, so that nothing is downloaded.
  const neighbours = [
    ["", "react"],
    ["", "react-dom"],
    ["", "@types/react"],
    ["", "@types/react-dom"],
    ["", "@types/node"],
    ["packages/adapters/lingui", "@lingui/core"],
    ["packages/adapters/lingui", "@lingui/message-utils"],
    ["packages/cli", "@messageformat/parser"],
    ["packages/cli", "ts-pattern"],
    ["packages/cli", "typescript"],
  ].map(([place, name]) =>
    realpathSync(path.join(workspace, place, "node_modules", name)),
  );

  // npm builds a folder that it installs. This one is built already, and needs nothing else, so it comes without its scripts.
  const i18next = path.join(consumer, "neighbours/i18next");

  cpSync(
    realpathSync(
      path.join(workspace, "packages/adapters/i18next/node_modules/i18next"),
    ),
    i18next,
    { recursive: true },
  );

  const { scripts, devDependencies, ...built } = JSON.parse(
    readFileSync(path.join(i18next, "package.json"), "utf8"),
  );

  assert(
    scripts.prepare !== undefined && devDependencies !== undefined,
    "i18next can come as it is again",
  );
  writeFileSync(path.join(i18next, "package.json"), JSON.stringify(built));

  run("npm", [
    "install",
    "--offline",
    "--no-audit",
    "--no-fund",
    ...tarballs,
    ...neighbours,
    i18next,
  ]);

  cpSync(path.join(workspace, "scripts/consumer"), consumer, {
    recursive: true,
  });

  // The whole life of a language, with the installed command, on files that nobody has compiled.
  assert.deepEqual(gloss("add", "uk"), {
    status: 0,
    lines: ["3 texts, 3 new, 0 gone"],
  });
  assert.equal(gloss("check").status, 1);
  assert.deepEqual(gloss("translate"), {
    status: 0,
    lines: ["uk  3 texts translated, waiting for a look"],
  });
  assert.equal(gloss("check").status, 1);
  assert.deepEqual(gloss("approve", "uk"), {
    status: 0,
    lines: ["3 texts approved"],
  });
  assert.deepEqual(gloss("check"), {
    status: 0,
    lines: ["uk  3 of 3 texts", "All texts are fine."],
  });
  assert.deepEqual(JSON.parse(gloss("check", "--json").lines.join("\n")), {
    findings: [],
    languages: { uk: { texts: 3, translated: 3, waiting: 0 } },
  });

  const compilers = [
    "node_modules/.bin/tsc",
    "tools/typescript-7/node_modules/.bin/tsc",
  ];

  const compile = (compiler, options, files) => {
    writeFileSync(
      path.join(consumer, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          exactOptionalPropertyTypes: true,
          skipLibCheck: false,
          target: "es2024",
          jsx: "react-jsx",
          types: ["node"],
          outDir: "build",
          rootDir: ".",
          ...options,
        },
        files,
      }),
    );

    return spawnSync(path.join(workspace, compiler), ["-p", "."], {
      cwd: consumer,
      encoding: "utf8",
    });
  };

  for (const compiler of compilers) {
    for (const lib of [["es2024"], ["es2024", "dom", "dom.iterable"]]) {
      const { status, stdout } = compile(
        compiler,
        {
          module: "nodenext",
          declaration: true,
          resolveJsonModule: true,
          lib,
        },
        ["src/app.tsx", "src/library.ts"],
      );

      assert.equal(status, 0, `${compiler} with ${lib}:\n${stdout}`);
      expectPage();
    }

    // The config is read by an editor too, and an app has a bundler.
    const configured = compile(
      compiler,
      { module: "preserve", noEmit: true, lib: ["es2024"] },
      ["gloss.config.ts"],
    );

    assert.equal(configured.status, 0, configured.stdout);

    const forgotten = compile(
      compiler,
      { module: "nodenext", noEmit: true, lib: ["es2024"] },
      ["src/unregistered.tsx"],
    );

    assert.equal(forgotten.status, 2, "nobody has to register a Gloss");
    assert.match(
      forgotten.stdout,
      /The hooks do not know your Gloss\. Write next to it/,
    );
  }

  writeFileSync(
    path.join(consumer, "size-app.js"),
    'export { Gloss, address, browser } from "@priemskiyyy/gloss"; export { GlossProvider, useGloss, useLanguage } from "@priemskiyyy/gloss-react";',
  );
  writeFileSync(
    path.join(consumer, "size-lingui.js"),
    'export { lingui } from "@priemskiyyy/gloss-lingui";',
  );

  const sizes = {
    app: await measure("size-app.js", [/^react/]),
    lingui: await measure("size-lingui.js", []),
  };

  for (const [name, size] of Object.entries(sizes)) {
    assert(
      size <= LARGEST[name],
      `${name} has ${size} bytes, not ${LARGEST[name]}`,
    );
  }

  console.log(
    `${packages.length} packages: packed, installed, type-checked on TypeScript 6 and 7, and run on Node ${process.version}. The core with the React part has ${sizes.app} bytes, and the Lingui adapter with Lingui ${sizes.lingui}, minified and compressed.`,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
