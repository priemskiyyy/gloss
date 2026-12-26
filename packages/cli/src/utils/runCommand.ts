import type { Command } from "src/types/Command";
import type { Project } from "src/types/Project";
import { addLanguages } from "src/utils/addLanguages";
import { approve } from "src/utils/approve";
import { check } from "src/utils/check";
import { extract } from "src/utils/extract";
import { keyless } from "src/utils/keyless";
import { stress } from "src/utils/stress";
import { translate } from "src/utils/translate";
import { match } from "ts-pattern";

/** Does what a command asks for. */
export const runCommand = async (command: Command, project: Project) =>
  match(command)
    .with({ type: "extract" }, (order) => extract(project, order))
    .with({ type: "check" }, ({ languages }) => check(project, languages))
    .with({ type: "add" }, ({ languages }) => addLanguages(project, languages))
    .with({ type: "translate" }, ({ languages }) =>
      translate(project, languages),
    )
    .with({ type: "keyless" }, () => keyless(project))
    .with({ type: "stress" }, (order) => stress(project, order))
    .with({ type: "approve" }, (order) => approve(project, order))
    .exhaustive();
