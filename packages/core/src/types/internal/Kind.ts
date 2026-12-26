import type { Syntax } from "src/types/Syntax";

declare const kind: unique symbol;

// Nothing ever has it. Without it the compiler would take a `t` of i18next for one of ICU, and one whose tags give elements for one that gives strings.
export type Kind<TSyntax extends Syntax, Node> = {
  [kind]?: { syntax: TSyntax; node: Node };
};
