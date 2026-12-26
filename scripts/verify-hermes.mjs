import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { workspace } from "./packages.mjs";

// Runs Gloss in Hermes, the engine of React Native, and compares every word with what Node says. It is the engine of a phone and not a phone.
//
// npm has only an old Hermes that runs on a computer, `hermes-engine-cli` 0.12. Build the one of your React Native, and say where it is:
//
//   git clone --depth 1 --branch hermes-v260318099.0.5 https://github.com/facebook/hermes
//   cmake -S hermes -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DHERMES_ENABLE_INTL=ON
//   ninja -C build hermes
//   HERMES=build/bin/hermes pnpm test:hermes

const { HERMES } = process.env;

if (HERMES === undefined) {
  console.error("HERMES has to name a hermes that runs here, see the script.");
  process.exit(1);
}

const project = path.join(workspace, "tests/hermes");
const output = path.join(workspace, ".artifacts/hermes");
const require = createRequire(path.join(project, "package.json"));
const { rolldown } = await import(require.resolve("rolldown"));
const { transformAsync } = require("@babel/core");

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });

// Hermes on a computer has `print` and no console. On a phone, React Native brings one.
const CONSOLE =
  'if (typeof console === "undefined") { globalThis.console = { log: print, warn: print, error: print }; }';

const build = async (name) => {
  const bundle = await rolldown({
    input: path.join(project, "src", `${name}.ts`),
    cwd: project,
    platform: "neutral",
    transform: {
      // The preset below reads no static blocks.
      target: "es2021",
      // Metro writes it into every app.
      define: { "process.env.NODE_ENV": '"production"' },
    },
    resolve: {
      alias: { src: path.join(project, "src") },
      mainFields: ["module", "main"],
    },
  });

  const {
    output: [{ code }],
  } = await bundle.generate({ format: "iife" });

  // As Metro does it, so that Hermes sees what it sees in an app.
  const transformed = await transformAsync(code, {
    babelrc: false,
    configFile: false,
    compact: false,
    filename: `${name}.js`,
    presets: [
      [
        require.resolve("@react-native/babel-preset"),
        {
          enableBabelRuntime: false,
          unstable_transformProfile: "hermes-stable",
        },
      ],
    ],
  });

  const file = path.join(output, `${name}.cjs`);

  writeFileSync(file, `${CONSOLE}\n${transformed.code}`);

  return file;
};

const read = (engine, args) => {
  const printed = execFileSync(engine, args, {
    encoding: "utf8",
    maxBuffer: 1e8,
    env: { ...process.env, TZ: "UTC" },
  });

  const answer = JSON.parse(printed.trimEnd().split("\n").at(-1));

  assert.equal(answer.error, undefined, `${engine}: ${answer.error}`);

  return answer;
};

const inHermes = (file) => read(HERMES, ["-O", "-Xmicrotask-queue", file]);
const inNode = (file) => read(process.execPath, [file]);

// Versions of ICU do not agree on which space is the right one.
const tidy = (value) =>
  JSON.parse(JSON.stringify(value).replaceAll(/[\u00A0\u202F]/g, " "));

const bare = inHermes(await build("bare"));

if (bare.lacking.includes("PluralRules")) {
  assert.match(bare.said, /this device has no Intl\.PluralRules/);
} else {
  assert.equal(bare.said, "Hello Ada");
}

const file = await build("run");
const [hermes, node] = [inHermes(file), inNode(file)];

assert.deepEqual(tidy(hermes.words), tidy(node.words));

const { broken } = hermes.words;

for (const words of broken) {
  assert.doesNotMatch(words, /[{}]|<\/|undefined|^\s*$/);
}

const inUkrainian = broken.filter((words) =>
  /\p{Script=Cyrillic}/u.test(words),
);

assert(inUkrainian.length > 50, "The broken file showed only the source");

const [english, ukrainian, arabic] = hermes.words.said;

assert.deepEqual(
  [english, ukrainian].map(({ errors }) => errors),
  [[], []],
);
assert(ukrainian.words.includes("5 днів") && arabic.words.includes("يومان"));

const { switch: switched, first, again } = hermes.took;

console.log(
  `Hermes lacks ${bare.lacking.join(", ") || "nothing"} and says so. With the polyfills it says the same as Node, word for word, also with ${broken.length} broken translations. 4,000 texts took ${switched} ms to switch, ${first} ms to say and ${again} ms to say again.`,
);
