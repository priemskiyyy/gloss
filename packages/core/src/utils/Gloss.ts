import type { AdapterSession } from "src/types/AdapterSession";
import type { CatalogSource } from "src/types/CatalogSource";
import type { Detector } from "src/types/Detector";
import type { Format } from "src/types/Format";
import type { GlossOptions } from "src/types/GlossOptions";
import type { Place } from "src/types/internal/Place";
import type { Join } from "src/types/Join";
import type { Language } from "src/types/Language";
import type { Page } from "src/types/Page";
import type { Source } from "src/types/Source";
import type { Status } from "src/types/Status";
import type { Switched } from "src/types/Switched";
import type { Syntax } from "src/types/Syntax";
import type { Translate } from "src/types/Translate";
import type { Wanted } from "src/types/Wanted";
import type { Words } from "src/types/Words";
import { protect } from "src/utils/common/protect";
import { GlossError } from "src/utils/GlossError";
import { asText } from "src/utils/internal/asText";
import { checkDevice } from "src/utils/internal/checkDevice";
import { createCatalogs } from "src/utils/internal/createCatalogs";
import { createFormat } from "src/utils/internal/createFormat";
import { createJoin } from "src/utils/internal/createJoin";
import { createKeeper } from "src/utils/internal/createKeeper";
import { createNamer } from "src/utils/internal/createNamer";
import { createSpeaker } from "src/utils/internal/createSpeaker";
import { createTeller } from "src/utils/internal/createTeller";
import { createTranslate } from "src/utils/internal/createTranslate";
import { getDirection } from "src/utils/internal/getDirection";
import { listIds } from "src/utils/internal/listIds";
import { matchLanguage } from "src/utils/internal/matchLanguage";
import { readTimeZone } from "src/utils/internal/readTimeZone";

/**
 * The texts of an app, in the language that is shown now.
 *
 * @example
 * const gloss = new Gloss({
 *   source: "en",
 *   adapter: lingui(),
 *   languages: { uk: () => import("./languages/uk.json") },
 * });
 *
 * await gloss.start();
 * gloss.t("Hello {name}", { name: "Ada" });
 */
export class Gloss<
  TSyntax extends Syntax,
  TNative,
  const TSource extends string,
  const TLanguages extends { [language: string]: CatalogSource },
  const TKeys extends boolean = false,
> implements Source<TSyntax, TKeys, TSource | (keyof TLanguages & string)> {
  /** The words of the language that is shown now. In React take `useGloss`, which renders again after a switch. */
  t: Translate<TSyntax, TKeys>;

  /** Like `t`, it may be taken out of the Gloss once, and follows the language. */
  format: Format = {
    number: (...given) => this.#words.format.number(...given),
    date: (...given) => this.#words.format.date(...given),
    relative: (...given) => this.#words.format.relative(...given),
    list: (...given) => this.#words.format.list(...given),
  };

  #options: GlossOptions<TSyntax, TNative, TSource, TLanguages, TKeys>;
  #ids: (TSource | (keyof TLanguages & string))[];
  #session: AdapterSession<TNative>;
  #tell: (error: GlossError) => void;
  #catalogs: ReturnType<typeof createCatalogs>;
  #speak: ReturnType<typeof createSpeaker>;
  #keeper: ReturnType<typeof createKeeper>;
  #name: ReturnType<typeof createNamer>;
  #listeners = new Set<() => void>();
  /** Counts what was asked for, so that an older answer cannot win. */
  #turn = 0;
  #version: string;
  #words: Words<TSyntax, TKeys>;
  #language: Language<TSource | (keyof TLanguages & string)>;

  constructor(
    options: GlossOptions<TSyntax, TNative, TSource, TLanguages, TKeys>,
  ) {
    const { source, languages, adapter, pseudo } = options;

    this.#ids = listIds(source, languages);
    checkDevice(this.#ids);

    this.#options = options;
    this.#tell = createTeller(options.onError);
    this.#session = adapter.open({ source });
    this.#keeper = createKeeper(options.storage, this.#tell);
    this.#name = createNamer(options.names, this.#tell);
    this.#catalogs = createCatalogs({
      source,
      languages,
      session: this.#session,
      syntax: adapter.syntax,
      tell: this.#tell,
      onArrive: () => {
        this.#refresh();
      },
    });
    this.#speak = createSpeaker({
      source,
      syntax: adapter.syntax,
      session: this.#session,
      has: this.#catalogs.has,
      pseudo,
      tell: this.#tell,
    });

    this.#version = this.#getVersion(source);
    this.#words = this.#createWords({ language: source, timeZone: undefined });
    this.#language = this.#createLanguage(
      source,
      { state: "ready" },
      this.#choose,
    );
    this.t = createTranslate({
      hasKeys: options.keys === true,
      say: (message, values) =>
        this.#speak(message, values, this.#place, asText),
    });

    // The forms of a plural in i18next stand in a file of the source. When it is here already, the first words need it.
    if (typeof languages[source] === "object") {
      this.#catalogs.load(source)?.then(this.#tellFailure, this.#tell);
    }
  }

  /** The library behind the adapter, for what Gloss does not cover. */
  get native() {
    return this.#session.native;
  }

  get language() {
    return this.#language;
  }

  get #place(): Place {
    return { language: this.#language.id, timeZone: undefined };
  }

  words = () => this.#words;

  subscribe = (listener: () => void) => {
    // Two parts of an app may hand over the same function.
    const own = () => {
      listener();
    };

    this.#listeners.add(own);

    return () => {
      this.#listeners.delete(own);
    };
  };

  render = <Node>(join: Join<Node>) => this.#createRendered(this.#place, join);

  /** One of your languages, always. It takes one language, a list, or the header `accept-language`. */
  match = (wanted: Wanted): TSource | (keyof TLanguages & string) =>
    matchLanguage(wanted, this.#ids) ?? this.#options.source;

  /** Shows what was chosen before, or what the device would like, or the source. It never throws. */
  start = async (): Promise<Switched> => {
    const turn = this.#takeTurn();

    const detectors: Detector[] = [
      this.#keeper.read,
      ...[this.#options.detect ?? []].flat(),
    ];

    for (const detect of detectors) {
      const found = await this.#ask(detect);

      if (turn !== this.#turn) {
        return { status: "replaced" };
      }

      if (found !== null) {
        return this.#change(found, turn);
      }
    }

    return this.#change(this.#options.source, turn);
  };

  /**
   * One language that nobody can switch: a page of a server, or an email. It rejects when the file does not come.
   *
   * @example
   * const page = await gloss.in(gloss.match(request.headers.get("accept-language")));
   */
  in = async (
    id: TSource | (keyof TLanguages & string),
    { timeZone }: { timeZone?: string | undefined } = {},
  ): Promise<Page<TSyntax, TKeys, TSource | (keyof TLanguages & string)>> => {
    if (!this.#ids.includes(id)) {
      throw this.#createUnknown(id);
    }

    const error = await this.#catalogs.load(id);

    if (error !== null) {
      throw error;
    }

    const place = { language: id, timeZone: this.#readTimeZone(timeZone, id) };
    const words = this.#createWords(place);

    const refuse = () =>
      Promise.resolve<Switched>({
        status: "failed",
        error: new GlossError({
          code: "one-language",
          message: "this page has one language. Switch the Gloss of the app.",
          language: id,
        }),
      });

    return {
      ...words,
      words: () => words,
      language: this.#createLanguage(id, { state: "ready" }, refuse),
      subscribe: () => () => {},
      render: (join) => this.#createRendered(place, join),
    };
  };

  /** Forgets who listens, and whatever is still on its way. */
  dispose = () => {
    this.#takeTurn();
    this.#listeners.clear();
    this.#show(this.#language.id, { state: "ready" });
  };

  #takeTurn = () => {
    this.#turn += 1;

    return this.#turn;
  };

  #tellFailure = (error: GlossError | null) => {
    if (error !== null) {
      this.#tell(error);
    }
  };

  #createUnknown = (id: string) =>
    new GlossError({
      code: "unknown-language",
      message: `"${id}" is none of your languages. There are ${this.#ids.join(", ")}.`,
      language: id,
    });

  /** A wrong one is told, and the page has the times of this machine: better than no page. */
  #readTimeZone = (timeZone: string | undefined, language: string) => {
    if (timeZone === undefined) {
      return undefined;
    }

    const known = readTimeZone(timeZone);

    if (known === null) {
      this.#tell(
        new GlossError({
          code: "value-wrong",
          message:
            "nobody knows this time zone. The page gets the one of this machine.",
          language,
        }),
      );

      return undefined;
    }

    return known;
  };

  #getVersion = (id: string) => `${id} ${this.#catalogs.getVersion(id)}`;

  #createWords = (place: Place): Words<TSyntax, TKeys> => ({
    t: createTranslate({
      hasKeys: this.#options.keys === true,
      say: (message, values) => this.#speak(message, values, place, asText),
    }),
    format: createFormat(place, {
      now: this.#options.now ?? (() => Date.now()),
      tell: this.#tell,
    }),
  });

  #createRendered = <Node>(
    place: Place,
    join: Join<Node>,
  ): Translate<TSyntax, TKeys, Node | string> =>
    createTranslate({
      hasKeys: this.#options.keys === true,
      say: (message, values) =>
        this.#speak<Node>(message, values, place, {
          join: createJoin(join),
          canShow: (result) => result !== undefined,
        }),
    });

  #createLanguage = (
    id: TSource | (keyof TLanguages & string),
    status: Status<TSource | (keyof TLanguages & string)>,
    set: Language<TSource | (keyof TLanguages & string)>["set"],
  ): Language<TSource | (keyof TLanguages & string)> => {
    const isMirrored = this.#options.pseudo === "mirrored";

    return {
      id,
      name: this.#name(id, id),
      direction: isMirrored ? "rtl" : getDirection(id),
      all: this.#ids.map((one) => ({ id: one, name: this.#name(one, id) })),
      status,
      set,
    };
  };

  #ask = async (detect: Detector) => {
    try {
      return matchLanguage(await detect(), this.#ids);
    } catch (cause) {
      this.#tell(
        new GlossError({
          code: "storage-failed",
          message: "nobody could say which language.",
          cause,
        }),
      );

      return null;
    }
  };

  #choose = async (
    id: TSource | (keyof TLanguages & string),
  ): Promise<Switched> => {
    if (!this.#ids.includes(id)) {
      const error = this.#createUnknown(id);

      this.#tell(error);

      return { status: "failed", error };
    }

    const switched = await this.#change(id, this.#takeTurn());

    // Only a choice is kept. What a phone says may be something else tomorrow.
    if (switched.status === "done") {
      await this.#keeper.keep(id);
    }

    return switched;
  };

  /** The words come first, and then everything changes at once. */
  #change = async (
    id: TSource | (keyof TLanguages & string),
    turn: number,
  ): Promise<Switched> => {
    const loading = this.#catalogs.load(id);

    if (loading !== null) {
      this.#show(this.#language.id, { state: "loading", language: id });

      const error = await loading;

      this.#tellFailure(error);

      if (turn !== this.#turn) {
        return { status: "replaced" };
      }

      // The source needs no file, as its words stand in the code.
      if (error !== null && id !== this.#options.source) {
        this.#show(this.#language.id, { state: "failed", language: id, error });

        return { status: "failed", error };
      }
    }

    this.#show(id, { state: "ready" });

    // Whoever heard of it may have switched again at once.
    if (this.#language.id !== id) {
      return { status: "replaced" };
    }

    return { status: "done" };
  };

  #refresh = () => {
    if (this.#version !== this.#getVersion(this.#language.id)) {
      this.#show(this.#language.id, this.#language.status);
    }
  };

  #show = (
    id: TSource | (keyof TLanguages & string),
    status: Status<TSource | (keyof TLanguages & string)>,
  ) => {
    const version = this.#getVersion(id);
    const hasNewWords = version !== this.#version;
    const wasReady = this.#language.status.state === "ready";

    if (!hasNewWords && wasReady && status.state === "ready") {
      return;
    }

    if (hasNewWords) {
      this.#version = version;
      this.#words = this.#createWords({ language: id, timeZone: undefined });
    }

    this.#language = this.#createLanguage(id, status, this.#choose);

    for (const listener of Array.from(this.#listeners)) {
      // Another one may have stopped it a moment ago.
      if (this.#listeners.has(listener)) {
        protect(listener);
      }
    }
  };
}
