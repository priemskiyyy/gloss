// Mistakes that somebody could make in this code. The tests have to notice each of them. See mutate.mjs.

const CORE = "packages/core/src/utils";
const GLOSS = `${CORE}/Gloss.ts`;
const READER = `${CORE}/internal/createReader.ts`;
const SPEAKER = `${CORE}/internal/createSpeaker.ts`;
const CATALOGS = `${CORE}/internal/createCatalogs.ts`;
const READ_CATALOG = `${CORE}/internal/readCatalog.ts`;
const KEEPER = `${CORE}/internal/createKeeper.ts`;
const TELLER = `${CORE}/internal/createTeller.ts`;
const PARSE = `${CORE}/internal/parseWords.ts`;
const FAULTS = `${CORE}/internal/listFaults.ts`;
const RESCUE = `${CORE}/internal/rescueWords.ts`;
const MATCH = `${CORE}/internal/matchLanguage.ts`;
const DIRECTION = `${CORE}/internal/getDirection.ts`;
const DISGUISE = `${CORE}/internal/disguise.ts`;
const VALUES = `${CORE}/internal/sortValues.ts`;
const FORMAT = `${CORE}/internal/createFormat.ts`;
const NAMER = `${CORE}/internal/createNamer.ts`;
const JOIN = `${CORE}/internal/createJoin.ts`;
const NODES = `${CORE}/internal/joinNodes.ts`;
const NAMES = `${CORE}/internal/names.ts`;
const MESSAGE_ID = `${CORE}/createMessageId.ts`;
const MOCK = "packages/core/src/mock/createMockAdapter.ts";
const MOCK_FILE = "packages/core/src/mock/createMockFile.ts";
const REACT = "packages/react/src";
const LINGUI = "packages/adapters/lingui/src/utils";
const I18NEXT = "packages/adapters/i18next/src/utils";
const CLI = "packages/cli/src/utils";

export const mutants = [
  // Nobody ever sees code or an empty place.
  {
    name: "an empty translation is shown",
    file: READ_CATALOG,
    before: `texts.filter(([, words]) => !isBlank(words))`,
    after: `texts`,
  },
  {
    name: "a translation without words is taken for a good one",
    file: FAULTS,
    before: `if (areBlank(nodes, known)) {`,
    after: `if (areBlank(nodes, known) && nodes.length > 99) {`,
  },
  {
    name: "a tag that lost its words is shown",
    file: FAULTS,
    before: `if (known.has(node.name) && areBlank(node.nodes, known)) {`,
    after: `if (known.has(node.name) && node.name === "") {`,
  },
  {
    name: "a brace of a translation is shown",
    file: FAULTS,
    before: `/[{}]/`,
    after: `/[}]{9}/`,
  },
  {
    name: "a tag that is cut off is shown",
    file: FAULTS,
    before: `  if (!isWhole) {`,
    after: `  if (!isWhole && nodes.length === 0) {`,
  },
  {
    name: "a text that is broken in the source too stays broken",
    file: SPEAKER,
    before: "return speak({ id: `\\u0000${id}`, text }, source);",
    after: "return speak({ id, text }, source);",
  },
  {
    name: "without a last resort, a broken source breaks the app",
    file: SPEAKER,
    before: `        const place = { language: source, timeZone };`,
    after: `        throw cause;`,
  },
  {
    name: "what a person typed becomes a tag",
    file: READER,
    before: `[name]: markAny(value) };`,
    after: `[name]: value };`,
  },
  {
    name: "a value that is refused with marks breaks the text",
    file: READER,
    before: `  } catch {
    return "";
  }`,
    after: `  } catch (error) {
    throw error;
  }`,
  },
  {
    name: "a brace that the source shows too is taken for a mistake",
    file: SPEAKER,
    before: `(one) => !next.faults.includes(one)`,
    after: `(one) => one !== ""`,
  },
  {
    name: "a text may bring the marks of Gloss",
    file: READER,
    before: `if (stripMarks(words) !== words) {`,
    after: `if (stripMarks(words) !== words && words === "") {`,
  },
  {
    name: "a person may type the marks of Gloss",
    file: VALUES,
    before: `values.push([name, stripMarks(value)]);`,
    after: `values.push([name, value]);`,
  },
  {
    name: "a number that is none is shown",
    file: VALUES,
    before: `(typeof value === "number" && !Number.isNaN(value))`,
    after: `typeof value === "number"`,
  },
  {
    name: "a date that is none is shown",
    file: VALUES,
    before: `return !Number.isNaN(value.getTime());`,
    after: `return true;`,
  },
  {
    name: "a tag that gives nothing leaves a hole",
    file: NODES,
    before: `if (!voice.canShow(shown)) {`,
    after: `if (!voice.canShow(shown) && node.name === "") {`,
  },
  {
    name: "a tag in itself ends too early",
    file: PARSE,
    before: `.lastIndexOf(name)`,
    after: `.indexOf(name)`,
  },
  {
    name: "a tag that nobody closed swallows its words",
    file: PARSE,
    before: `    add(...nodes);
  }

  return`,
    after: `  }

  return`,
  },
  {
    name: "a tag with an attribute is shown as code",
    file: PARSE,
    before: `(?:\\\\s+[\\\\w:-]+\\\\s*=`,
    after: `(?:\\\\s+[\\\\w:-]{99}\\\\s*=`,
  },
  {
    name: "the last resort says the first form and not the last",
    file: RESCUE,
    before: `const [, form = last] = OTHER.exec(whole) ?? [];`,
    after: `const form = last;`,
  },
  {
    name: "the last resort shows $t(…)",
    file: RESCUE,
    before: `    .replaceAll(NESTED, "$1")\n`,
    after: "",
  },
  // The words first, then everything at once, and the last asked wins.
  {
    name: "the quicker file wins",
    file: GLOSS,
    before: `      if (turn !== this.#turn) {
        return { status: "replaced" };
      }

      // The source`,
    after: `      // The source`,
  },
  {
    name: "a store that is slow wins over a choice",
    file: GLOSS,
    before: `      if (turn !== this.#turn) {
        return { status: "replaced" };
      }

      if (found`,
    after: `      if (found`,
  },
  {
    name: "whoever stops listening still hears",
    file: GLOSS,
    before: `      this.#listeners.delete(own);`,
    after: ``,
  },
  {
    name: "every text renders again without a reason",
    file: GLOSS,
    before: `    if (hasNewWords) {`,
    after: `    if (hasNewWords || !wasReady) {`,
  },
  {
    name: "a listener that breaks stops the others",
    file: GLOSS,
    before: `      protect(listener);`,
    after: `      listener();`,
  },
  {
    name: "the file of the source changes words that nobody hears of",
    file: CATALOGS,
    before: `    onArrive();\n`,
    after: ``,
  },
  {
    name: "offline once is offline for ever",
    file: CATALOGS,
    before: `      loading.delete(language);`,
    after: ``,
  },
  {
    name: "a file is asked for twice",
    file: CATALOGS,
    before: `        loading.set(language, waiting);\n`,
    after: ``,
  },
  {
    name: "without the file of the source no language is shown",
    file: CATALOGS,
    before: `      return error;
    });`,
    after: `      return error ?? spareError;
    });`,
  },
  {
    name: "a failed file shows a language without words",
    file: GLOSS,
    before: `      if (error !== null && id !== this.#options.source) {`,
    after: `      if (error !== null && id === "") {`,
  },
  // What the device says is not a choice.
  {
    name: "what the device says is kept as a choice",
    file: GLOSS,
    before: `      if (found !== null) {
        return this.#change(found, turn);`,
    after: `      if (found !== null) {
        await this.#keeper.keep(found);

        return this.#change(found, turn);`,
  },
  {
    name: "an old choice overtakes a new one in a slow store",
    file: KEEPER,
    before: `        if (own !== latest) {
          return;
        }

`,
    after: ``,
  },
  {
    name: "a store that breaks breaks the switch",
    file: KEEPER,
    before: `        } catch (cause) {`,
    after: `        } catch (cause) {
          throw cause;`,
  },
  // Told once, and never with a value.
  {
    name: "a list with a hundred rows tells a hundred problems",
    file: TELLER,
    before: `      if (told.has(name)) {`,
    after: `      if (told.has(name) && name === "") {`,
  },
  {
    name: "two that waited for one file tell it twice",
    file: TELLER,
    before: `    if (known.has(error)) {`,
    after: `    if (known.has(error) && error.text !== null) {`,
  },
  {
    name: "a missing text is told by nobody",
    file: SPEAKER,
    before: `if (language !== source && !has(language, id)) {`,
    after: `if (language !== source && !has(language, id) && id === "") {`,
  },
  {
    name: "a language with q=0 is wanted",
    file: MATCH,
    before: `      if (weight === 0) {`,
    after: `      if (weight < 0) {`,
  },
  {
    name: "the order of a header counts and not its weights",
    file: MATCH,
    before: `.sort((one, other) => other.weight - one.weight)`,
    after: `.sort(() => 0)`,
  },
  {
    name: "Portuguese of Portugal gets English",
    file: MATCH,
    before: `const candidates = written.length > 0 ? written : near;`,
    after: `const candidates = written.slice(0, 0);`,
  },
  {
    name: "Taiwan reads simplified Chinese",
    file: MATCH,
    before: `return "hant";`,
    after: `return "hans";`,
  },
  {
    name: "Norway gets English",
    file: MATCH,
    before: `  ["nb", "no"],\n`,
    after: ``,
  },
  {
    name: "Kurdish in Arabic letters runs from the left",
    file: DIRECTION,
    before: `SCRIPTS.has(script)`,
    after: `LANGUAGES.has(base)`,
  },
  {
    name: "a pseudo language changes what a person typed",
    file: DISGUISE,
    before: `node.kind === "words" ? change(node.text) : node.text`,
    after: `change(node.text)`,
  },
  {
    name: "two meanings are one",
    file: MESSAGE_ID,
    before: "return `${text} [${meaning}]`;",
    after: "return text;",
  },
  {
    name: "a page forgets its time zone",
    file: FORMAT,
    before: `{ timeZone, ...options }`,
    after: `{ ...options }`,
  },
  {
    name: "59.6 minutes are 60 minutes and no hour",
    file: FORMAT,
    before: `const rounded = Math.round(Math.abs(seconds) / best.seconds) * best.seconds;`,
    after: `const rounded = Math.abs(seconds);`,
  },
  {
    name: "a phone never reads the file with the names",
    file: NAMER,
    before: `    if (written !== undefined) {`,
    after: `    if (written !== undefined && id === "") {`,
  },
  {
    name: "words stand in more pieces than they need",
    file: JOIN,
    before: `if (typeof part === "string" && typeof before === "string") {`,
    after: `if (typeof part === "string" && before === "") {`,
  },
  {
    name: "the mock knows no translations",
    file: MOCK,
    before: `known.get(id) ?? text`,
    after: `text`,
  },
  {
    name: "every render makes new words",
    file: `${REACT}/utils/createRenderer.ts`,
    before: `    known.set(words, made);\n`,
    after: ``,
  },
  {
    name: "a hook outside of the provider says nothing useful",
    file: `${REACT}/utils/createHooks.tsx`,
    before: "`Gloss: ${reader} was called",
    after: "`Gloss: it was called",
  },
  {
    name: "a library that forgot its provider is sent to the one of the app",
    file: `${REACT}/utils/createGlossReact.ts`,
    before: `"its <GlossProvider>, the one that createGlossReact made with it."`,
    after: `"a <GlossProvider>."`,
  },
  {
    name: "all hooks share one context",
    file: `${REACT}/utils/createHooks.tsx`,
    before: `const Context = createContext<SourceOf<TKind> | null>(null);`,
    after: `const Context = (createHooks.shared ??= createContext<SourceOf<TKind> | null>(null));`,
  },
  {
    name: "a cookie with a longer name is taken for ours",
    file: `${CORE}/cookie.ts`,
    before: "one.startsWith(`${name}=`)",
    after: "one.includes(`${name}=`)",
  },
  {
    name: "a cookie is gone when the browser closes",
    file: `${CORE}/cookie.ts`,
    before: "; max-age=${YEAR}",
    after: "",
  },
  {
    name: "a cookie counts only below the page that wrote it",
    file: `${CORE}/cookie.ts`,
    before: "; path=/",
    after: "",
  },
  {
    name: "a server that starts complains about its cookies",
    file: `${CORE}/cookie.ts`,
    before: `if (typeof document === "undefined") {`,
    after: `if (name === "") {`,
  },
  {
    name: "what a broken server says becomes a translation",
    file: `${CORE}/fetched.ts`,
    before: `if (!answer.ok) {`,
    after: `if (answer.status === 0) {`,
  },
  {
    name: "a file is asked for before anybody wants it",
    file: `${CORE}/fetched.ts`,
    before: `(file: string | URL) => async () => {
  const answer = await fetch(file);`,
    after: `(file: string | URL, asked = fetch(file)) => async () => {
  const answer = await asked;`,
  },
  {
    name: "a list of elements without keys",
    file: `${REACT}/utils/createRenderer.ts`,
    before: `createElement(Fragment, null, ...parts)`,
    after: `createElement(Fragment, null, parts)`,
  },
  {
    name: "Lingui shows a # inside of a select",
    file: `${LINGUI}/internal/readText.ts`,
    before: `      return [counted.name, "number"];`,
    after: `      return token;`,
  },
  {
    name: "Lingui counts wrong from an offset",
    file: `${LINGUI}/internal/readText.ts`,
    before: `(format.offset ?? 0) !== 0`,
    after: `(format.offset ?? 0) === 99`,
  },
  {
    name: "a # in quotes counts",
    file: `${LINGUI}/internal/readText.ts`,
    before: `    if (words === "#") {`,
    after: `    if (words === "##") {`,
  },
  {
    name: "Lingui leaves an empty place for a select without other",
    file: `${LINGUI}/internal/checkValues.ts`,
    before: 'return forms.includes("other") || forms.includes(String(value));',
    after: "return true;",
  },
  {
    name: "Lingui says undefined",
    file: `${LINGUI}/internal/checkValues.ts`,
    before: `if (value === undefined || value === null) {`,
    after: `if (value === null) {`,
  },
  {
    name: "a long date is a short one when a page has a time zone",
    file: `${LINGUI}/internal/getMomentOptions.ts`,
    before: `["long", { ...day, month: "long" }]`,
    after: `["long", { ...day }]`,
  },
  {
    name: "i18next splits a sentence at its colon",
    file: `${I18NEXT}/i18next.ts`,
    before: `          nsSeparator: false,
          missingInterpolationHandler`,
    after: `          nsSeparator: ":",
          missingInterpolationHandler`,
  },
  {
    name: "i18next splits a sentence at its dot",
    file: `${I18NEXT}/i18next.ts`,
    before: `          keySeparator: false,
          nsSeparator: false,
          missingInterpolationHandler`,
    after: `          keySeparator: ".",
          nsSeparator: false,
          missingInterpolationHandler`,
  },
  {
    name: "i18next writes a value for a browser",
    file: `${I18NEXT}/i18next.ts`,
    before: `        : { interpolation: { escapeValue: false } };`,
    after: `        : {};`,
  },
  {
    name: "i18next says nothing about a value that is not there",
    file: `${I18NEXT}/i18next.ts`,
    before: `          missingInterpolationHandler: complain,`,
    after: `          missingInterpolationHandler: () => "",`,
  },
  {
    name: "i18next forgets the time zone of a page",
    file: `${I18NEXT}/i18next.ts`,
    before: `{ lng: language, timeZone }`,
    after: `{ lng: language }`,
  },
  {
    name: "i18next shows the id where a form is missing",
    file: `${I18NEXT}/i18next.ts`,
    before: `const words = has(id) ? catalog.get(exactUsedKey) : text;`,
    after: `const words = catalog.get(exactUsedKey) ?? text;`,
  },
  {
    name: "i18next shows $t( of another text",
    file: `${I18NEXT}/internal/checkText.ts`,
    before: `  if (text.replaceAll(NESTED, "").includes("$t(")) {`,
    after: `  if (text === "$t(") {`,
  },
  {
    name: "an instance of yours is started a second time",
    file: `${I18NEXT}/i18next.ts`,
    before: `if (!native.isInitialized && !native.isInitializing) {`,
    after: `if (!native.isInitialized) {`,
  },
  {
    name: "the lock holds lines, so two branches fight over it",
    file: `${CLI}/internal/collectTexts.ts`,
    before: `addOnce(known.files, name);`,
    after: `addOnce(known.files, place);`,
  },
  {
    name: "a text that changed a little loses its words",
    file: `${CLI}/internal/followTexts.ts`,
    before: `const LEAST_SCORE = 0.7;`,
    after: `const LEAST_SCORE = 9;`,
  },
  {
    name: "a text follows one that has nothing to do with it",
    file: `${CLI}/internal/followTexts.ts`,
    before: `const LEAST_SCORE = 0.7;`,
    after: `const LEAST_SCORE = 0.1;`,
  },
  {
    name: "a text follows one that is twice as long",
    file: `${CLI}/internal/followTexts.ts`,
    before: ` || !isLikeLong(one.text, old.text)`,
    after: ``,
  },
  {
    name: "the first text takes a translation, and not the one that fits best",
    file: `${CLI}/internal/followTexts.ts`,
    before: `  ).toSorted(byScore);`,
    after: `  );`,
  },
  {
    name: "one translation goes to two texts, and nobody hears of it",
    file: `${CLI}/internal/followTexts.ts`,
    before: `isShared: !free.includes(best)`,
    after: `isShared: false`,
  },
  {
    name: "nobody has to look after a text changed",
    file: `${CLI}/internal/takeWords.ts`,
    before: `      locked.text !== text ||`,
    after: `      false ||`,
  },
  {
    name: "another meaning keeps the words, and nobody has to look",
    file: `${CLI}/internal/takeWords.ts`,
    before: `(isMoved && !hasKeys) ||`,
    after: `false ||`,
  },
  {
    name: "a second extract ends the wait",
    file: `${CLI}/internal/takeWords.ts`,
    before: `isWaiting(locked, language, joinWords(old)),`,
    after: `false,`,
  },
  {
    name: "a wait goes on when somebody changed the words",
    file: `${CLI}/internal/isWaiting.ts`,
    before: `locked?.review?.[language] === words;`,
    after: `locked?.review?.[language] !== undefined;`,
  },
  {
    name: "words that somebody wrote for the new text are thrown away",
    file: `${CLI}/internal/takeWords.ts`,
    before: `if (isMoved && own.size > 0) {`,
    after: `if (isMoved && own.size > 99) {`,
  },
  {
    name: "a wrong folder throws every translation away",
    file: `${CLI}/extract.ts`,
    before: `texts.size === 0 && before.lock.size > 0`,
    after: `texts.size === 0 && before.lock.size > 9999`,
  },
  {
    name: "a file with a mistake loses its texts",
    file: `${CLI}/internal/readCalls.ts`,
    before: `if (mistake !== undefined) {`,
    after: `if (mistake !== undefined && mistake.position > 9999) {`,
  },
  {
    name: "a formatter and the command take turns",
    file: `${CLI}/internal/changeJson.ts`,
    before: `    isSame(readFileSync(file, "utf8"), JSON.stringify(value))`,
    after: `    readFileSync(file, "utf8") === \`\${JSON.stringify(value, null, 2)}\\n\``,
  },
  {
    name: "a name that somebody wrote is written over",
    file: `${CLI}/internal/nameLanguages.ts`,
    before: `if (typeof name === "string") {`,
    after: `if (typeof name === "number") {`,
  },
  {
    name: "texts are sorted by where they stand",
    file: `${CLI}/internal/mergeTexts.ts`,
    before: `const sorted = [...texts].sort(([one], [other]) => compareNames(one, other));`,
    after: `const sorted = [...texts];`,
  },
  {
    name: "a text that is put together is only skipped",
    file: `${CLI}/internal/collectTexts.ts`,
    before: `if (texts !== null) {`,
    after: `if (texts !== null || place !== "") {`,
  },
  {
    name: "one key may have two texts",
    file: `${CLI}/internal/collectTexts.ts`,
    before: `if (known.text !== text) {`,
    after: `if (known.text === "") {`,
  },
  {
    name: "a text of two halves is no text",
    file: `${CLI}/internal/readStrings.ts`,
    before: `node.operatorToken.kind === ts.SyntaxKind.PlusToken`,
    after: `node.operatorToken.kind === ts.SyntaxKind.MinusToken`,
  },
  {
    name: "a choice has only its first text",
    file: `${CLI}/internal/readStrings.ts`,
    before: `return [...yes, ...no];`,
    after: `return yes;`,
  },
  {
    name: "a note is lost when its text stands a few lines below",
    file: `${CLI}/internal/readCalls.ts`,
    before: `lines.find((one) => one >= line),`,
    after: `lines.find((one) => one === line || one === line + 1),`,
  },
  {
    name: "tests are read for texts",
    file: `${CLI}/internal/listFiles.ts`,
    before: ` && !UNSHIPPED.test(name)`,
    after: ``,
  },
  {
    name: "a folder called build is never read",
    file: `${CLI}/internal/listFiles.ts`,
    before: `(hasOutput && OUTPUT.includes(name))`,
    after: `OUTPUT.includes(name)`,
  },
  {
    name: "check does not see that the code changed",
    file: `${CLI}/internal/isOutdated.ts`,
    before: `lock.get(id)?.text !== text`,
    after: `lock.get(id) === undefined`,
  },
  {
    name: "a text that is gone from the code is no change",
    file: `${CLI}/internal/isOutdated.ts`,
    before: `lock.size !== texts.size ||`,
    after: "",
  },
  {
    name: "a value that is lost is not told",
    file: `${CLI}/internal/judgeLost.ts`,
    before: `if (!pairs.some(({ words }) => isSeen(words))) {`,
    after: `if (pairs.length > 9999) {`,
  },
  {
    name: "an apostrophe may switch a value off",
    file: `${CLI}/internal/judgeLost.ts`,
    before: `kind === "moment" && !own.values.has(name)`,
    after: `kind === "moment" && name === ""`,
  },
  {
    name: "a value that nobody knows is not told",
    file: `${CLI}/internal/judgeShape.ts`,
    before: `return [tellWrong(\`does not know {\${name}}\`)];`,
    after: `return [];`,
  },
  {
    name: "a tag that is lost is not told",
    file: `${CLI}/internal/judgeShape.ts`,
    before: `return [tellWrong(\`lost <\${tag}>\`)];`,
    after: `return [];`,
  },
  {
    name: "a name of a select may be translated",
    file: `${CLI}/internal/judgeShape.ts`,
    before: `if (strange.length > 0) {`,
    after: `if (strange.length > 99) {`,
  },
  {
    name: "a value is shown as the code writes it",
    file: `${CLI}/internal/judgeShape.ts`,
    before: `if (needed === "choice") {`,
    after: `if (needed === "list") {`,
  },
  {
    name: "the forms of the source are enough for Ukrainian",
    file: `${CLI}/internal/judgeForms.ts`,
    before: `return [{ kind: "wrong", said }];`,
    after: `return [{ kind: "odd", said }];`,
  },
  {
    name: "a number with words of its own still needs its form",
    file: `${CLI}/internal/listForms.ts`,
    before: `if (except.has(\`=\${number}\`)) {`,
    after: `if (except.has(\`\${number}\`)) {`,
  },
  {
    name: "French needs a form for a million",
    file: `${CLI}/internal/listForms.ts`,
    before: `[...Array(201).keys(), 0.5, 1.5]`,
    after: `[...Array(201).keys(), 0.5, 1.5, 1_000_000]`,
  },
  {
    name: "1 and 21 may sound the same",
    file: `${CLI}/internal/findTwins.ts`,
    before: `          !isMeant(one, other),`,
    after: `          !isMeant(one, other) &&
          index > 99,`,
  },
  {
    name: "a text that shows no number is blamed for it",
    file: `${CLI}/internal/judgeTwins.ts`,
    before: `one.words === other.words || (!showsCount(one) && !showsCount(other))`,
    after: `one.words === other.words`,
  },
  {
    name: "a broken translation is fine",
    file: `${CLI}/createComparer.ts`,
    before: `        ? [tellWrong(after.reason)]`,
    after: `        ? []`,
  },
  {
    name: "only the first arm of a select is said",
    file: `${CLI}/internal/listTrials.ts`,
    before: `[...own].map((arm): Choices => [...choices, [name, arm]]),`,
    after: `[...own]
            .slice(0, 1)
            .map((arm): Choices => [...choices, [name, arm]]),`,
  },
  {
    name: "a value that a whole arm lost is told for one number",
    file: `${CLI}/internal/judgeLost.ts`,
    before: `lost.length === arm.length`,
    after: `lost.length === 0`,
  },
  {
    name: "a number may have no word of its own",
    file: `${CLI}/internal/judgeLost.ts`,
    before: `if (lost.filter(isCounted).length === arm.filter(isCounted).length) {`,
    after: `if (lost.length > 0) {`,
  },
  {
    name: "a brace that people see is fine",
    file: `${CLI}/internal/judgeSaid.ts`,
    before: `words.faults.filter((fault) => !text.faults.includes(fault))`,
    after: `words.faults.filter((fault) => text.faults.includes(fault))`,
  },
  {
    name: "a missing form of i18next is fine",
    file: `${CLI}/internal/checkLanguage.ts`,
    before: `find("missing", \`has no words for \${quoteAll(forms)}\`)`,
    after: `find("odd", \`has no words for \${quoteAll(forms)}\`)`,
  },
  {
    name: "the forms of i18next stay behind when a text changes",
    file: `${CLI}/internal/renameEntries.ts`,
    before: `id + entry.slice(from.length),`,
    after: `id,`,
  },
  {
    name: "what is odd fails too",
    file: `${CLI}/check.ts`,
    before: `findings.filter(({ kind }) => kind !== "odd").length`,
    after: `findings.length`,
  },
  {
    name: "check fails with 0",
    file: `${CLI}/runCli.ts`,
    before: `    return 1;`,
    after: `    return 0;`,
  },
  {
    name: "approve is about all languages",
    file: `${CLI}/approve.ts`,
    before: `const { [language]: words, ...others } = review;`,
    after: `const { [language]: words } = review;
    const others = {};`,
  },
  {
    name: "approve says nothing about a text that does not wait",
    file: `${CLI}/approve.ts`,
    before: `isFine: strange.length === 0,`,
    after: `isFine: true,`,
  },
  {
    name: "add empties a file that is there",
    file: `${CLI}/extract.ts`,
    before: `if (!before.catalogs.has(language)) {`,
    after: `if (language !== "") {`,
  },
  {
    name: "words from before Gloss are thrown away",
    file: `${CLI}/internal/mergeTexts.ts`,
    before: `isPruning ? [] : listStrays(catalogs, owners)`,
    after: `[]`,
  },
  {
    name: "most translations go when the folder is wrong",
    file: `${CLI}/extract.ts`,
    before: `gone.length * 2 > size`,
    after: `gone.length > 9999`,
  },
  {
    name: "half of the texts may not go",
    file: `${CLI}/extract.ts`,
    before: `gone.length * 2 > size`,
    after: `gone.length * 2 >= size`,
  },
  {
    name: "a small app may not lose its texts",
    file: `${CLI}/extract.ts`,
    before: `lostWithText.length > FEW && `,
    after: `lostWithText.length > 0 && `,
  },
  {
    name: "a text that nobody can read takes its translation along",
    file: `${CLI}/extract.ts`,
    before: `lostWithText.length > 0 && problems.length > 0`,
    after: `problems.length > 9999`,
  },
  {
    name: "words that nobody asks for can never go",
    file: `${CLI}/extract.ts`,
    before: `if (isDoubtful && !isPruning) {`,
    after: `if (isDoubtful) {`,
  },
  {
    name: "nobody hears which words are gone",
    file: `${CLI}/extract.ts`,
    before: `        lost,
        (id, languages)`,
    after: `        [],
        (id, languages)`,
  },
  {
    name: "a text that went along with another one is called lost",
    file: `${CLI}/internal/listLostWords.ts`,
    before: `if (taken.has(id)) {`,
    after: `if (taken.has("")) {`,
  },
  {
    name: "the file of the source says what the code says, and it is called lost",
    file: `${CLI}/internal/listLostWords.ts`,
    before: `if (texts.get(id)?.text === words) {`,
    after: `if (id === "") {`,
  },
  {
    name: "half of the files are written",
    file: `${CLI}/internal/writeFiles.ts`,
    before: `  for (const { draft, target } of written) {
    renameSync(draft, target);
  }
`,
    after: ``,
  },
  {
    name: "a file that failed leaves drafts behind",
    file: `${CLI}/internal/writeFiles.ts`,
    before: `rmSync(draft);`,
    after: `written.push();`,
  },
  {
    name: "an entry that a merge doubled is read",
    file: `${CLI}/internal/readJson.ts`,
    before: `if (twice !== undefined) {`,
    after: `if (twice === "") {`,
  },
  {
    name: "a file called pt_BR is skipped without a word",
    file: `${CLI}/internal/listLanguages.ts`,
    before: `if (wrong !== undefined) {`,
    after: `if (wrong === "") {`,
  },
  {
    name: "a key that ends like a form belongs to another text",
    file: `${CLI}/internal/listEntries.ts`,
    before: `if (!hasCount(text, syntax)) {`,
    after: `if (syntax === "icu") {`,
  },
  {
    name: "a text that lost its number loses its words",
    file: `${CLI}/internal/renameEntries.ts`,
    before: `[...entries.values()].slice(-1)`,
    after: `[...entries.values()].slice(0, 0)`,
  },
  {
    name: "a key without a text is told as something else",
    file: `${CLI}/internal/collectTexts.ts`,
    before: `(second === undefined || ts.isObjectLiteralExpression(second))`,
    after: `second === null`,
  },
  {
    name: "a model writes over the words of a person",
    file: `${CLI}/internal/saveWords.ts`,
    before: `filter(([entry]) => !known.has(entry))`,
    after: `filter(([entry]) => entry !== "")`,
  },
  {
    name: "a model fills the forms of a text that says every number alike",
    file: `${CLI}/internal/saveWords.ts`,
    before: `known.has(message.id) || fresh.length === 0`,
    after: `fresh.length === 0`,
  },
  {
    name: "words come for a text that changed while the model was thinking",
    file: `${CLI}/internal/saveWords.ts`,
    before: `if (!catalog || locked?.text !== message.text) {`,
    after: `if (!catalog || !locked) {`,
  },
  {
    name: "an answer that was cut off is worth nothing",
    file: `${CLI}/internal/readAnswer.ts`,
    before: `return new Map(listPairs(said));`,
    after: `return new Map();`,
  },
  {
    name: "a note of a model is taken for a translation",
    file: `${CLI}/internal/readAnswer.ts`,
    before: `if (isRecord(inside) && others.length === 0) {`,
    after: `if (isRecord(inside)) {`,
  },
  {
    name: "keyless loses the words that no key asks for",
    file: `${CLI}/keyless.ts`,
    before: `if (strays.length > 0) {`,
    after: `if (strays.length > 9999) {`,
  },
  {
    name: "keyless breaks a translation that asks for another key",
    file: `${CLI}/keyless.ts`,
    before: `syntax === "i18next" && nested.length > 0`,
    after: `syntax === "i18next" && nested.length > 9999`,
  },
  {
    name: "t! and (t) are not found",
    file: `${CLI}/internal/unwrap.ts`,
    before: `ts.isNonNullExpression(node) ||`,
    after: `ts.isAsExpression(node) ||`,
  },
  {
    name: "a file with t! is not even read",
    file: `${CLI}/internal/readCalls.ts`,
    before: `[(<.?!)]`,
    after: `[(<.]`,
  },
  {
    name: "a call that may not happen gets its meaning in the wrong place",
    file: `${CLI}/internal/rewriteCalls.ts`,
    before: `(node.questionDotToken ?? node.expression).getEnd()`,
    after: `node.expression.getEnd()`,
  },
  {
    name: "the forms of the source are never looked at",
    file: `${CLI}/check.ts`,
    before: `findings.push(...one.findings);`,
    after: `findings.push(...(language === source ? [] : one.findings));`,
  },
  {
    name: "the forms of the source are compared with themselves",
    file: `${CLI}/internal/checkLanguage.ts`,
    before: `isSource ? new Map<string, string>() : forms`,
    after: `forms`,
  },
  {
    name: "a tag in another alphabet is lost, and nobody says so",
    file: "packages/core/src/utils/listTags.ts",
    before: "`<(${names.tag})(",
    after: "`<([a-z]+)(",
  },
  {
    name: "only our digits are digits",
    file: `${CLI}/internal/showsNumber.ts`,
    before: `words.includes(new Intl.NumberFormat(language).format(number)) ||`,
    after: ``,
  },
  {
    name: "only the digits of the language are digits",
    file: `${CLI}/internal/showsNumber.ts`,
    before: ` ||
    words.includes(\`\${number}\`)`,
    after: ``,
  },
  {
    name: "two numbers of a text are the same one",
    file: `${CLI}/internal/listTrials.ts`,
    before: `others[names.indexOf(name) % others.length]`,
    after: `others[0]`,
  },
  {
    name: "a number is tried next to itself",
    file: `${CLI}/internal/listTrials.ts`,
    before: "!`${count}`.includes(`${other}`)",
    after: "other !== count + 9999",
  },
  {
    name: "only one number of a text is tried",
    file: `${CLI}/internal/findTwins.ts`,
    before: `trial.arms === arms && trial.counted === counted`,
    after: `trial.arms === arms`,
  },
  {
    name: "101 is not tried in Slovenian",
    file: `${CLI}/internal/listNumbers.ts`,
    before: `numbers.slice(0, 2)`,
    after: `numbers.slice(0, 1)`,
  },
  {
    name: "a value that only chooses is lost, though nobody ever saw it",
    file: `${CLI}/internal/judgeLost.ts`,
    before: `return judgeUnseen(name, kind);`,
    after: `return [tell()];`,
  },
  {
    name: "Japanese says the same for one and for many, and that is odd",
    file: `${CLI}/internal/judgeLost.ts`,
    before: `kind === "number" && hasOneForm`,
    after: `kind === "number" && name === ""`,
  },
  {
    name: "a plural that shows no number needs all forms",
    file: `${CLI}/internal/judgeForms.ts`,
    before: `isCopy && isShown?.(name) &&`,
    after: `isCopy &&`,
  },
  {
    name: "Hebrew needs a word of its own for two",
    file: `${CLI}/internal/judgeForms.ts`,
    before: `isCopy && isShown?.(name) && !isOptional(language, lost)`,
    after: `isCopy && isShown?.(name)`,
  },
  {
    name: "a sign of JavaScript in front of a value is not told",
    file: `${CLI}/internal/judgeWriting.ts`,
    before: `SIGN.test(words) && !SIGN.test(text)`,
    after: `SIGN.test(words) && SIGN.test(text)`,
  },
  {
    name: "an entity in the code is not told",
    file: `${CLI}/internal/judgeShown.ts`,
    before: `if (fault.startsWith("it shows a sign of HTML")) {`,
    after: `if (fault === "") {`,
  },
  {
    name: "a value that an apostrophe switched off is not told in the code",
    file: `${CLI}/internal/judgeShown.ts`,
    before: `if (fault.startsWith("it shows a brace")) {`,
    after: `if (fault === "") {`,
  },
  {
    name: "a brace that people should type is told as a mistake",
    file: `${CLI}/internal/judgeShown.ts`,
    before: `(?!\\})`,
    after: ``,
  },
  {
    name: "two braces on purpose are told as a value",
    file: `${CLI}/internal/judgeShown.ts`,
    before: `if (!text.includes(shown)) {`,
    after: `if (text === shown) {`,
  },
  {
    name: "a tag of the code that never ends is not told",
    file: `${CLI}/internal/judgeShown.ts`,
    before: `if (fault.startsWith("a tag does not")) {`,
    after: `if (fault === "") {`,
  },
  {
    name: "check says that all is fine next to a note",
    file: `${CLI}/check.ts`,
    before: `if (odd > 0) {`,
    after: `if (odd > 9999) {`,
  },
  {
    name: "a space without a width is a translation",
    file: "packages/core/src/utils/common/isBlank.ts",
    before: `\\u200B-\\u200F`,
    after: ``,
  },
  {
    name: "a country is taken for a language",
    file: `${CLI}/internal/readLanguage.ts`,
    before: `if (nameLanguage(language, "en") === language) {`,
    after: `if (language === "") {`,
  },
  {
    name: "an answer of the model gets into the file unseen",
    file: `${CLI}/internal/acceptWords.ts`,
    before: `if (reasons.length > 0) {`,
    after: `if (reasons.length > 99) {`,
  },
  {
    name: "what a model wrote does not wait for anybody",
    file: `${CLI}/internal/saveWords.ts`,
    before: `      [language]: joinWords(pickEntries(catalog, message, syntax)),
`,
    after: ``,
  },
  {
    name: "a wrong answer gets no second chance",
    file: `${CLI}/translate.ts`,
    before: `open.length === 0 ? [] : await ask(open)`,
    after: `open`,
  },
  {
    name: "a model that fails costs everything it wrote before",
    file: `${CLI}/translate.ts`,
    before: `done.translated += saveWords(project, { language, accepted });`,
    after: `done.translated += accepted.length;`,
  },
  {
    name: "a key of <Trans> is missing, and nobody hears of it",
    file: `${CLI}/internal/collectTexts.ts`,
    before: `    problems.push(...listForeign(words, name));
`,
    after: ``,
  },
  {
    name: "a model is asked for texts that are gone",
    file: `${CLI}/translate.ts`,
    before: `  requireFresh(collectTexts(project).texts, lock);
`,
    after: ``,
  },
  {
    name: "a model is asked for what is there already",
    file: `${CLI}/internal/listOpen.ts`,
    before: `    if (known.has(entry)) {
      return [];
    }
`,
    after: ``,
  },
  {
    name: "half of the forms of a text go into the next piece",
    file: `${CLI}/internal/splitGaps.ts`,
    before: `last.length + group.length > size`,
    after: `last.length > size`,
  },
  {
    name: "the answers go to the wrong texts",
    file: `${CLI}/createModel.ts`,
    before: `\`\${index + 1}\``,
    after: `\`\${index}\``,
  },
  {
    name: "keyless mixes two meanings",
    file: `${CLI}/internal/joinSenses.ts`,
    before: `return others === undefined || joinWords(others) === joinWords(entries);`,
    after: `return true;`,
  },
  {
    name: "two meanings get the same name",
    file: `${CLI}/internal/nameSenses.ts`,
    before: `      .filter((end) => !others.has(end))
`,
    after: ``,
  },
  {
    name: "keyless loses a comment",
    file: `${CLI}/internal/rewriteCalls.ts`,
    before: `between.trim() === "" ? "" : between.trimStart()`,
    after: `""`,
  },
  {
    name: "keyless writes from the beginning, so the places move",
    file: `${CLI}/internal/rewriteCalls.ts`,
    before: `other.start - one.start`,
    after: `one.start - other.start`,
  },
  {
    name: "keyless begins with a text that nobody can translate",
    file: `${CLI}/keyless.ts`,
    before: `if (problems.length > 0) {`,
    after: `if (problems.length > 99) {`,
  },
  {
    name: "after keyless, everybody has to look at everything again",
    file: `${CLI}/internal/unkeyFiles.ts`,
    before: `isNew && waits.get(words) !== false`,
    after: `true`,
  },
  {
    name: "a sign of HTML is shown",
    file: FAULTS,
    before: `  tellSigns("a sign of HTML", ENTITY);`,
    after: ``,
  },
  {
    name: "an address between < and > is taken for a tag",
    file: "packages/core/src/utils/internal/createReader.ts",
    before: "words.includes(`<${one}`)",
    after: "false",
  },
  {
    name: "a value behind </ is taken for the end of a tag",
    file: "packages/core/src/utils/internal/createReader.ts",
    before: "words.includes(`</${one}`)",
    after: "false",
  },
  {
    name: "nobody looks closer at words with an ampersand",
    file: "packages/core/src/utils/internal/createReader.ts",
    before: `const CODE = /[<>{}&]/;`,
    after: `const CODE = /[<>{}]/;`,
  },
  {
    name: "a tag that was cut off is shown",
    file: FAULTS,
    before: `  tellSigns("a piece of a tag", piece);`,
    after: ``,
  },
  {
    name: "the end of a tag is shown in a text without tags",
    file: FAULTS,
    before: `/<\\/|\\/>/g`,
    after: `/<\\/{9}/g`,
  },
  {
    name: "a sign in a text without tags is taken for a tag",
    file: FAULTS,
    before: `known.size === 0`,
    after: `known.size === -1`,
  },
  {
    name: "an arrow in a translation is taken for a tag",
    file: FAULTS,
    before: `.replaceAll(ARROW, "")`,
    after: ``,
  },
  {
    name: "a file of a test never arrives",
    file: MOCK_FILE,
    before: `    now.forEach(how);
`,
    after: ``,
  },
  {
    name: "chance has no seed",
    file: `${CORE}/createRandom.ts`,
    before: `state = ((state * 31 + byte) % (SIZE - 1)) + 1;`,
    after: `state = 1 + byte - byte;`,
  },
  {
    name: "stress never breaks a translation",
    file: `${CLI}/stress.ts`,
    before: `await sayAll(language, hurt);`,
    after: `await sayAll(language, catalog);`,
  },
  {
    name: "stress does not see code",
    file: `${CLI}/internal/findSpill.ts`,
    before: `if (!isMeant && showsCode(`,
    after: `if (isMeant && showsCode(`,
  },
  {
    name: "stress does not see an empty place",
    file: `${CLI}/internal/findSpill.ts`,
    before: `if (shown.trim() === "" &&`,
    after: `if (shown.trim() === "never" &&`,
  },
  {
    name: "stress finds something, and exits with 0",
    file: `${CLI}/stress.ts`,
    before: `isFine: spills.length === 0,`,
    after: `isFine: true,`,
  },
  {
    name: "a brace that the source shows excuses every brace",
    file: FAULTS,
    before: `: \${signs.join(" ")}\``,
    after: `\``,
  },
  {
    name: "a tag is only called in Latin letters",
    file: NAMES,
    before: `tag: \`[^\${NONE}.]+\``,
    after: `tag: \`[\\w-]+\``,
  },
  {
    name: "a value is only called in Latin letters when all else fails",
    file: NAMES,
    before: `value: \`[^\${NONE}]+\``,
    after: `value: \`[\\w.]+\``,
  },
  {
    name: "a mark around a value is part of a name",
    file: NAMES,
    before: `\\\\uFDD0\\\\uFDD1";`,
    after: `";`,
  },
  {
    name: "a text in a list becomes a tag",
    file: READER,
    before: `    return value.map(markAny);`,
    after: `    return value;`,
  },
  {
    name: "nobody looks for code in a list",
    file: "packages/core/src/utils/internal/createReader.ts",
    before: `  [value]
    .flat()
    .some(`,
    after: `  [value]
    .some(`,
  },
  {
    name: "a field that no text asks for is told as wrong",
    file: VALUES,
    before: `    } else if (isNeeded) {`,
    after: `    } else {`,
  },
  {
    name: "a function that no text asks for is a tag",
    file: VALUES,
    before: `isNeeded && isTag<Node>(value)`,
    after: `isTag<Node>(value)`,
  },
  {
    name: "a getter of a class is no value",
    file: VALUES,
    before: `...Object.keys(source), ...inherited`,
    after: `...Object.keys(source)`,
  },
  {
    name: "what every object has is a value",
    file: VALUES,
    before: ` && !(name in Object.prototype)`,
    after: ``,
  },
  {
    name: "an answer that is nothing at all breaks the app",
    file: VALUES,
    before: `isRecord(given) ? given : {}`,
    after: `given`,
  },
  {
    name: "a group in a file is no text",
    file: READ_CATALOG,
    before: `      return listTexts(words, \`\${id}.\`);`,
    after: `      return [];`,
  },
  {
    name: "the answer of a server is a file without texts",
    file: READ_CATALOG,
    before: `texts.length === 0 && Object.keys(file).length > 0`,
    after: `texts.length < 0`,
  },
  {
    name: "a header may be as long as anybody likes",
    file: MATCH,
    before: `const LONGEST = 35;`,
    after: `const LONGEST = 35_000;`,
  },
  {
    name: "34 hours are tomorrow",
    file: FORMAT,
    before: `const days = there.day - here.day;`,
    after: `const days = Math.round((at.getTime() - from.getTime()) / DAY / 1000);`,
  },
  {
    name: "the calendar is the one of this machine",
    file: FORMAT,
    before: `        timeZone,
        year: "numeric",`,
    after: `        year: "numeric",`,
  },
  {
    name: "a day of this month is in the next one",
    file: FORMAT,
    before: `turned[unit] === value`,
    after: `value !== 0`,
  },
  {
    name: "a day that is not over is today, or in 0 days",
    file: FORMAT,
    before: `if (day === readCalendar(from).day) {`,
    after: `if (day === -1) {`,
  },
  {
    name: "a date that is none ends the page",
    file: FORMAT,
    before: `      if (at === null) {
        return sayNothing("date");
      }

      return dates(options).format(at);`,
    after: `      return dates(options).format(at ?? Number.NaN);`,
  },
  {
    name: "a distance to nowhere ends the page",
    file: FORMAT,
    before: `if (at === null || from === null) {`,
    after: `if (from === null || at === undefined) {`,
  },
  {
    name: "nothing is the number 0",
    file: FORMAT,
    before: `value !== null && value !== "" && `,
    after: ``,
  },
  {
    name: "a wrong value in a list is not told",
    file: FORMAT,
    before: `        sayNothing("list");`,
    after: ``,
  },
  {
    name: "an old format stays in the old language",
    file: GLOSS,
    before: `    this.#words = this.#createWords({ language: source, timeZone: undefined });`,
    after: `    this.#words = this.#createWords({ language: source, timeZone: undefined });
    this.format = this.#words.format;`,
  },
  {
    name: "a time zone that nobody knows ends the page",
    file: GLOSS,
    before: `    if (known === null) {`,
    after: `    if (known === "") {`,
  },
  {
    name: "a name of a running app ends elsewhere than one in the types",
    file: NAMES,
    before: "+,/:;",
    after: "+,:;",
  },
  {
    name: "a text tells what the one before it told",
    file: `${CORE}/createSayer.ts`,
    before: `    told = [];

`,
    after: "",
  },
  {
    name: "who was stopped by another listener hears it all the same",
    file: GLOSS,
    before: `if (this.#listeners.has(listener)) {`,
    after: `if (listener !== null) {`,
  },
  {
    name: "a promise without a catch breaks a listener",
    file: `${CORE}/common/protect.ts`,
    before: `Promise.resolve(answer).catch(complain);`,
    after: `answer.catch(complain);`,
  },
  {
    name: "keys that are a word count as yes",
    file: `${CLI}/internal/readProject.ts`,
    before: `typeof keys === "boolean"`,
    after: `keys !== null`,
  },
  {
    name: "a model hears of a form without an example",
    file: `${CLI}/internal/describeForms.ts`,
    before: `listNumbers(language)`,
    after: `[0, 1, 2, 3, 5, 11, 21, 22, 100, 1.5]`,
  },
  {
    name: "a listener that switched back loses its choice",
    file: GLOSS,
    before: `    if (this.#language.id !== id) {
      return { status: "replaced" };
    }
`,
    after: ``,
  },
  {
    name: "a hundred wrong rows are told a hundred times",
    file: TELLER,
    before: ` || code === "value-wrong"`,
    after: ``,
  },
  {
    name: "a name that a phone lacks is told again by whoever hears of it",
    file: TELLER,
    before: ` || code === "device-lacks"`,
    after: ``,
  },
  {
    name: "a date in a translation is shown as a program writes it",
    file: `${LINGUI}/internal/checkMoments.ts`,
    before: `      values[name] instanceof Date ||
`,
    after: ``,
  },
  {
    name: "the milliseconds of a date are shown",
    file: `${LINGUI}/internal/checkMoments.ts`,
    before: `      moments.some((moment) => moment.name === name)`,
    after: `      moments.length > 99`,
  },
  {
    name: "a server holds every text once for each time zone",
    file: `${LINGUI}/lingui.ts`,
    before: `demands.some(isMoment) ? timeZone : undefined`,
    after: `timeZone`,
  },
  {
    name: "another text in another text may be missing",
    file: `${I18NEXT}/internal/checkText.ts`,
    before: `      checkText(words, given, [...above, id]);`,
    after: ``,
  },
  {
    name: "a text that asks for itself never ends",
    file: `${I18NEXT}/internal/checkText.ts`,
    before: `if (above.includes(id)) {`,
    after: `if (above.length < 0) {`,
  },
  {
    name: "a list is shown as a program writes it",
    file: `${I18NEXT}/internal/checkText.ts`,
    before: `kind === "" && Array.isArray(value)`,
    after: `kind === " " && Array.isArray(value)`,
  },
  {
    name: "a style that is wrong shows the date as code",
    file: `${I18NEXT}/internal/readValues.ts`,
    before: `new Moment(value)`,
    after: `new Date(value)`,
  },
  {
    name: "the milliseconds of a date are shown by i18next",
    file: `${I18NEXT}/internal/readValues.ts`,
    before: `typeof value === "number" && moments.has(name)`,
    after: `typeof value === "number" && moments.size > 99`,
  },
  // The next four: two parts of a pattern that both take a space try each way to share a long row of them.
  {
    name: "the last resort tries each way to share a row of spaces",
    file: RESCUE,
    before: String.raw`const NESTED = /\$t\(([^,)]*)(?:,[^)]*)?\)/g;`,
    after: String.raw`const NESTED = /\$t\(\s*([^,)]*?)\s*(?:,[^)]*)?\)/g;`,
  },
  {
    name: "i18next tries each way to share a row of spaces in a place",
    file: `${I18NEXT}/internal/listPlaces.ts`,
    before: String.raw`-?([^,{}]+)(?:`,
    after: String.raw`-?\s*([^,{}]+?)\s*(?:`,
  },
  {
    name: "i18next tries each way to share a row of spaces in another text",
    file: `${I18NEXT}/internal/checkText.ts`,
    before: String.raw`\(([^,)]+)(?:`,
    after: String.raw`\(\s*([^,)]+?)\s*(?:`,
  },
  {
    name: "a text of i18next is read in each way to share a row of spaces",
    file: `${CLI}/internal/readI18nextShape.ts`,
    before: String.raw`-?([^{},]+)(?:`,
    after: String.raw`-?\s*([^{},]+?)\s*(?:`,
  },
  {
    name: "a sum with a name in it counts as read",
    file: `${CLI}/internal/readStrings.ts`,
    before: `if (left === undefined || right === undefined) {
      return undefined;
    }`,
    after: `if (left === undefined || right === undefined) {
      return [];
    }`,
  },
  {
    name: "a piece of a tag before a number below zero is an arrow",
    file: FAULTS,
    before: String.raw`<-(?!\d)`,
    after: "<-",
  },
  {
    name: "the command takes a piece of a tag before a number for an arrow",
    file: `${CLI}/internal/showsCode.ts`,
    before: String.raw`<-(?!\d)`,
    after: "<-",
  },
];
