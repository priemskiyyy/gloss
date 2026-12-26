import {
  createContext,
  use,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Kind } from "src/types/Kind";
import type { SourceOf } from "src/types/SourceOf";
import { createRenderer } from "src/utils/createRenderer";

/** A provider and the hooks that read from it. `advice` says where the provider belongs, for whoever forgot it. */
export const createHooks = <TKind extends Kind>(advice: string) => {
  const Context = createContext<SourceOf<TKind> | null>(null);
  const renderWords = createRenderer<TKind>();

  const useSource = (reader: string) => {
    const source = use(Context);

    if (source === null) {
      throw new Error(`Gloss: ${reader} was called outside of ${advice}`);
    }

    return source;
  };

  return {
    GlossProvider: ({
      gloss,
      children,
    }: {
      gloss: SourceOf<TKind>;
      children: ReactNode;
    }) => <Context value={gloss}>{children}</Context>,
    useGloss: () => {
      const source = useSource("useGloss");
      const read = () => renderWords(source);

      return useSyncExternalStore(source.subscribe, read, read);
    },
    useLanguage: () => {
      const source = useSource("useLanguage");
      const read = () => source.language;

      return useSyncExternalStore(source.subscribe, read, read);
    },
  };
};
