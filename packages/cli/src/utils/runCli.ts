import path from "node:path";
import { inspect } from "node:util";
import type { Io } from "src/types/Io";
import type { Order } from "src/types/Order";
import { getReason } from "src/utils/internal/getReason";
import { readProject } from "src/utils/internal/readProject";
import { readOrder } from "src/utils/readOrder";
import { runCommand } from "src/utils/runCommand";

const USAGE = `Usage: gloss <command> [--config <file>] [--json]

  extract                      reads the code, and writes the texts
  check [language…]            says what is missing, old, wrong or odd
  add <language…>              begins a new language
  translate [language…]        asks your model for what is missing
  approve <language> [text…]   somebody looked, and it is fine
  keyless                      takes the keys out of the code
  stress [language…]           says every text with values that nobody expected,
                               also after it was broken on purpose

  --config   another file than gloss.config.ts
  --json     prints the report as JSON
  --prune    lets extract take translations away that no text asks for
  --times    how many rounds of stress, 10 unless you say so
  --seed     the same word brings the same stress

Exits with 0 when all is well, with 1 when there is something to do, and with 2
when it could not do it.`;

const load = async (file: string, io: Io) => {
  try {
    return await io.load(file);
  } catch (error) {
    throw new Error(`${file} could not be loaded.\n\n${inspect(error)}`, {
      cause: error,
    });
  }
};

/** Does what somebody typed behind `gloss`, and gives back the code to exit with. */
export const runCli = async (given: string[], io: Io) => {
  let order: Order;

  try {
    order = readOrder(given);
  } catch (error) {
    io.err(`${getReason(error)}\n\n${USAGE}`);

    return 2;
  }

  if (order.type === "help") {
    io.out(USAGE);

    return 0;
  }

  const { command, isJson } = order;
  const file = path.resolve(io.folder, order.file);

  try {
    const project = readProject(await load(file, io), file);
    const { lines, json, isFine } = await runCommand(command, project);

    io.out(isJson ? JSON.stringify(json, null, 2) : lines.join("\n"));

    if (isFine) {
      return 0;
    }

    return 1;
  } catch (error) {
    io.err(error instanceof Error ? error.message : inspect(error));

    return 2;
  }
};
