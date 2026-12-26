// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { createElement, memo, useMemo, type ReactNode } from "react";
import { GlossProvider } from "src/context/GlossProvider";
import { createApp } from "src/hooks/createApp.fixture";
import { useGloss } from "src/hooks/useGloss";
import { useLanguage } from "src/hooks/useLanguage";
import { afterEach, describe, expect, test, vi } from "vitest";

afterEach(cleanup);

const Hello = () => {
  const { t } = useGloss();

  return <p data-testid="hello">{t("Hello {name}", { name: "Ada" })}</p>;
};

const Terms = ({ name }: { name: string }) => {
  const { t } = useGloss();

  return (
    <p data-testid="terms">
      {t("Read the <link>terms of {name}</link> now", {
        name,
        link: (words) => <a href="/terms">{words}</a>,
      })}
    </p>
  );
};

const Settings = () => {
  const { all, id, status, set, direction } = useLanguage();

  return (
    <div data-testid="settings" dir={direction}>
      {id} {status.state}
      {all.map((language) => (
        <button key={language.id} onClick={() => set(language.id)}>
          {language.name.own}
        </button>
      ))}
    </div>
  );
};

const read = (id: string) => screen.getByTestId(id).innerHTML;

describe("useGloss", () => {
  test("a link stands where the translation puts it", async () => {
    const { gloss } = createApp();

    render(
      <GlossProvider gloss={gloss}>
        <Terms name="Ada" />
      </GlossProvider>,
    );

    expect(read("terms")).toBe(
      'Read the <a href="/terms">terms of Ada</a> now',
    );

    await act(() => gloss.language.set("uk"));

    expect(read("terms")).toBe(
      'Прочитайте зараз <a href="/terms">умови Ada</a>',
    );
  });

  test("what somebody typed is never a tag", () => {
    const { gloss, errors } = createApp();

    render(
      <GlossProvider gloss={gloss}>
        <Terms name="</link><link>x" />
      </GlossProvider>,
    );

    expect(read("terms")).toBe(
      'Read the <a href="/terms">terms of &lt;/link&gt;&lt;link&gt;x</a> now',
    );
    expect(errors).toEqual([]);
  });

  test("React hears no word about missing keys", () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});

    const Links = () => {
      const link = (words: ReactNode) => <a href="/">{words}</a>;

      return (
        <section>
          {useGloss().t("Read <link>this</link> and <link>that</link>", {
            link,
          })}
        </section>
      );
    };

    render(
      <GlossProvider gloss={createApp().gloss}>
        <Links />
      </GlossProvider>,
    );

    expect(complain).not.toHaveBeenCalled();

    // React warns once for each kind of parent. It still can, so no other test has used up the <section>.
    render(createElement("section", null, [createElement("a"), "and"]));

    expect(complain).toHaveBeenCalledOnce();
  });

  test("what is remembered by t changes with the language, and only then", async () => {
    const { gloss } = createApp();
    const compute = vi.fn();
    const seen = new Set<unknown>();

    // This is how the React Compiler remembers.
    const Remembering = () => {
      const { t } = useGloss();

      seen.add(t);

      const words = useMemo(() => {
        compute();

        return t("Settings");
      }, [t]);

      return <p data-testid="remembered">{words}</p>;
    };

    const show = () => (
      <GlossProvider gloss={gloss}>
        <Remembering />
      </GlossProvider>
    );

    const { rerender } = render(show());

    rerender(show());
    expect(compute).toHaveBeenCalledTimes(1);

    await act(() => gloss.language.set("uk"));

    expect(read("remembered")).toBe("Налаштування");
    expect(compute).toHaveBeenCalledTimes(2);
    expect(seen.size).toBe(2);
  });

  test("while a language is on its way, no text renders again", async () => {
    const { gloss } = createApp();
    const count = vi.fn();

    const Text = memo(() => {
      count();

      return useGloss().t("Settings");
    });

    render(
      <GlossProvider gloss={gloss}>
        <Text />
        <Settings />
      </GlossProvider>,
    );

    await act(async () => {
      const switched = gloss.language.set("uk");

      await Promise.resolve();
      await switched;
    });

    expect(count).toHaveBeenCalledTimes(2);
  });

  test("two pages in one tree speak two languages", async () => {
    const { gloss } = createApp();

    render(
      <GlossProvider gloss={gloss}>
        <Hello />
        <GlossProvider gloss={await gloss.in("uk")}>
          <Terms name="Ada" />
        </GlossProvider>
      </GlossProvider>,
    );

    expect(read("hello")).toBe("Hello Ada");
    expect(read("terms")).toContain("Прочитайте");
  });
});

describe("useLanguage", () => {
  test("shows all languages, and switches", async () => {
    const { gloss } = createApp();

    render(
      <GlossProvider gloss={gloss}>
        <Settings />
      </GlossProvider>,
    );

    expect(read("settings")).toContain("en ready");

    await act(async () => {
      screen.getByText("Українська").click();
      await Promise.resolve();
    });

    expect(read("settings")).toContain("uk ready");

    await act(() => gloss.language.set("ar"));

    expect(screen.getByTestId("settings").dir).toBe("rtl");
  });

  test("offline it says so, and the words stay", async () => {
    const { gloss } = createApp({
      loadUkrainian: () => Promise.reject(new Error("offline")),
    });

    render(
      <GlossProvider gloss={gloss}>
        <Hello />
        <Settings />
      </GlossProvider>,
    );

    await act(() => gloss.language.set("uk"));

    expect(read("settings")).toContain("en failed");
    expect(read("hello")).toBe("Hello Ada");
  });
});

test.each([
  ["useGloss", Hello],
  ["useLanguage", Settings],
])("%s outside of a provider says what to do", (name, Component) => {
  vi.spyOn(console, "error").mockImplementation(() => {});

  expect(() => render(<Component />)).toThrow(
    `Gloss: ${name} was called outside of a <GlossProvider>`,
  );
});
