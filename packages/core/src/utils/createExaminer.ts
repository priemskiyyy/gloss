import type { Adapter } from "src/types/Adapter";
import type { Catalog } from "src/types/Catalog";
import type { Message } from "src/types/Message";
import type { Examined } from "src/types/tools/Examined";
import type { Values } from "src/types/Values";
import { createReader } from "src/utils/internal/createReader";
import { listWords } from "src/utils/internal/listWords";
import { readCatalog } from "src/utils/internal/readCatalog";

/**
 * Says the texts of a language as an app would, and names what nobody should see. For tools that look at translations. What cannot be said at all throws.
 *
 * @example
 * const examine = createExaminer({ adapter: lingui(), source: "en", language: "uk", catalog });
 *
 * examine({ id: "Pay {sum}", text: "Pay {sum}" }, { values: { sum: "5 €" }, tags: [] });
 */
export const createExaminer = ({
  adapter,
  source,
  language,
  catalog,
}: {
  adapter: Adapter;
  source: string;
  language: string;
  catalog: Catalog;
}) => {
  const session = adapter.open({ source });
  const read = createReader({ session, marksAll: false });

  session.load(language, readCatalog(catalog));

  return (
    message: Message,
    { values, tags }: { values: Values; tags: string[] },
  ): Examined => {
    const { nodes, faults } = read(message, {
      values,
      tags: new Set(tags),
      language,
      timeZone: undefined,
    });

    return { words: listWords(nodes).join(""), faults };
  };
};
