import type { Hint, Language, Source, Words } from "@priemskiyyy/gloss";
import type { ReactNode } from "react";
import type { KindOf } from "src/types/KindOf";
import type { KnownKind } from "src/types/KnownKind";

type Known<TGloss> = KnownKind<KindOf<TGloss>>;

/** What `createGlossReact` gives. A library that exports it needs a name for every type in here, so they are all ones that Gloss exports. */
export type GlossReact<TGloss> = {
  /** Hands the words to the hooks next to it, and to no others. */
  GlossProvider: (props: {
    gloss: Source<
      Known<TGloss>["syntax"],
      Known<TGloss>["keys"],
      Known<TGloss>["id"]
    > &
      ([KindOf<TGloss>] extends [null]
        ? Hint<"The hooks do not know your Gloss. Write createGlossReact<typeof gloss>()">
        : unknown);
    children: ReactNode;
  }) => ReactNode;
  /** The words of the language that is shown. */
  useGloss: () => Words<
    Known<TGloss>["syntax"],
    Known<TGloss>["keys"],
    ReactNode
  >;
  /** The language itself, for the settings. */
  useLanguage: () => Language<Known<TGloss>["id"]>;
};
