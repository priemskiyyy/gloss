import { inspect } from "node:util";
import { createRandom, createSayer } from "@priemskiyyy/gloss/tools";
import type { Entries } from "src/types/Entries";
import type { Project } from "src/types/Project";
import type { Report } from "src/types/Report";
import type { Spill } from "src/types/Spill";
import { createFiles } from "src/utils/internal/createFiles";
import { findSpill } from "src/utils/internal/findSpill";
import { formatCount } from "src/utils/internal/formatCount";
import { hurtWords } from "src/utils/internal/hurtWords";
import { joinWords } from "src/utils/internal/joinWords";
import { pickEntries } from "src/utils/internal/pickEntries";
import { pickValues } from "src/utils/internal/pickValues";
import { rehearse } from "src/utils/internal/rehearse";
import { requireLanguages } from "src/utils/internal/requireLanguages";

// Nobody reads more, and the first ones say enough.
const LISTED = 20;

const formatSpill = ({ language, id, words, values, shown, said }: Spill) => {
  const parts = [language, JSON.stringify(id)];

  // The language of the code has its words in the code.
  if (words !== "") {
    parts.push(JSON.stringify(words));
  }

  const given = inspect(
    Object.fromEntries(
      Object.entries(values).filter(([, value]) => typeof value !== "function"),
    ),
    { breakLength: Infinity, maxStringLength: 40 },
  );

  return `${parts.join("  ")}  with ${given} ${said}: ${JSON.stringify(shown)}`;
};

const listSpills = (spills: Spill[]) => {
  const { length } = spills;

  if (length === 0) {
    return ["Nobody saw code or an empty place."];
  }

  return [
    ...spills.slice(0, LISTED).map(formatSpill),
    `${formatCount(length, "time")} somebody saw what nobody should. The first ${Math.min(length, LISTED)} are above, and --json has all.`,
  ];
};

/** Says every text with values that nobody expected, and once more after its translation was broken on purpose. Nobody may ever see code or an empty place. */
export const stress = async (
  project: Project,
  {
    languages,
    times,
    seed,
  }: { languages: string[]; times: number; seed: string },
): Promise<Report> => {
  const { source, syntax, adapter } = project;
  const files = createFiles(project);
  const lock = files.readLock();
  const catalogs = files.readCatalogs();
  const forms = catalogs.get(source) ?? new Map<string, string>();
  const random = createRandom(seed);
  const spills: Spill[] = [];
  const begun = performance.now();

  let said = 0;
  let replaced = 0;

  const open = (language: string, catalog: Entries) =>
    createSayer({
      adapter: adapter(),
      source,
      language,
      catalogs: {
        [source]: Object.fromEntries(forms),
        [language]: Object.fromEntries(catalog),
      },
    });

  const rehearsals = rehearse(lock, {
    source,
    forms,
    syntax,
    say: await open(source, forms),
  });

  const sayAll = async (language: string, catalog: Entries) => {
    const say = await open(language, catalog);

    for (const rehearsal of rehearsals) {
      const { message, needs } = rehearsal;
      const values = pickValues(needs, random);
      const { words: shown, told } = say(message, values);
      const spill = findSpill(shown, { values, rehearsal });

      said += 1;
      replaced += told.includes("text-broken") ? 1 : 0;

      if (spill !== null) {
        const words = joinWords(pickEntries(catalog, message, syntax));

        spills.push({
          language,
          id: message.id,
          words,
          values,
          shown,
          said: spill,
        });
      }
    }
  };

  // The language of the code is said too, and it needs no file.
  const all = new Map([[source, forms], ...catalogs]);

  for (const [language, catalog] of requireLanguages(all, languages)) {
    for (let round = 0; round < times; round += 1) {
      const hurt = new Map(
        [...catalog].map(([id, words]) => [
          id,
          hurtWords(words, { random, syntax }),
        ]),
      );

      await sayAll(language, catalog);
      await sayAll(language, hurt);
    }
  }

  const took = Math.round(performance.now() - begun);

  return {
    isFine: spills.length === 0,
    json: { seed, times, texts: lock.size, said, replaced, took, spills },
    lines: [
      `${formatCount(lock.size, "text")}, said ${formatCount(said, "time")} in ${(took / 1000).toFixed(1)} s, with the seed "${seed}".`,
      `${formatCount(replaced, "time")} the words were too broken, and the source stood in.`,
      ...listSpills(spills),
    ],
  };
};
