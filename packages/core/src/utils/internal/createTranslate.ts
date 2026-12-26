import type { Message } from "src/types/Message";
import type { Syntax } from "src/types/Syntax";
import type { Translate } from "src/types/Translate";
import type { Values } from "src/types/Values";
import { createMessageId } from "src/utils/createMessageId";

type Options<Node> = {
  hasKeys: boolean;
  say: (message: Message, values: Values) => Node | string;
};

/** Makes a `t`. The compiler knows from the text what it takes and gives, and the code below does not, so this signature is the border between the two. */
export function createTranslate<
  TSyntax extends Syntax,
  TKeys extends boolean,
  Node,
>(options: Options<Node>): Translate<TSyntax, TKeys, Node | string>;

export function createTranslate<Node>({
  hasKeys,
  say,
}: Options<Node>): unknown {
  if (hasKeys) {
    return (key: string, text: string, values: Values = {}) =>
      say({ id: key, text }, values);
  }

  const translate = (text: string, values: Values = {}) =>
    say({ id: text, text }, values);

  return Object.assign(translate, {
    as: (meaning: string, text: string, values: Values = {}) =>
      say({ id: createMessageId(text, meaning), text }, values),
  });
}
