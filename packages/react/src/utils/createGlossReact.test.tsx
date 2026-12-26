// @vitest-environment jsdom
import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { act, cleanup, render, screen } from "@testing-library/react";
import { useMemo, type ReactNode } from "react";
import { GlossProvider } from "src/context/GlossProvider";
import { createApp } from "src/hooks/createApp.fixture";
import { useGloss } from "src/hooks/useGloss";
import { createGlossReact } from "src/utils/createGlossReact";
import { afterEach, describe, expect, test, vi } from "vitest";

afterEach(cleanup);

// `set` never rejects. A test hears of it when it does.
const fail = (error: unknown) => {
  throw error;
};

// A package that other people install: a card with a link in its text, and a place for what the app puts into it.
const openGloss = (language: string) => {
  const gloss = new Gloss({
    source: "en",
    adapter: lingui(),
    languages: {
      uk: {
        "Your <link>cart</link>": "Ваш <link>кошик</link>",
        Settings: "Параметри",
      },
    },
  });

  gloss.language.set(gloss.match(language)).catch(fail);

  return gloss;
};

const library = createGlossReact<ReturnType<typeof openGloss>>();

const Title = () => {
  const { t } = library.useGloss();

  return (
    <h2>
      {t("Your <link>cart</link>", {
        link: (words) => <a href="/cart">{words}</a>,
      })}
    </h2>
  );
};

const Card = ({
  language,
  children,
}: {
  language: string;
  children?: ReactNode;
}) => {
  const gloss = useMemo(() => openGloss(language), [language]);

  return (
    <library.GlossProvider gloss={gloss}>
      <Title />
      {children}
    </library.GlossProvider>
  );
};

const AppSettings = () => {
  const { t } = useGloss();

  return <p>{t("Settings")}</p>;
};

describe("a library with hooks of its own", () => {
  test("a tag of its text becomes an element, in the language of the app", () => {
    const { container, rerender } = render(<Card language="uk-UA" />);

    expect(container.innerHTML).toBe('<h2>Ваш <a href="/cart">кошик</a></h2>');

    rerender(<Card language="ja" />);
    expect(container.innerHTML).toBe('<h2>Your <a href="/cart">cart</a></h2>');
  });

  test("what the app puts into it still speaks the words of the app", async () => {
    const { gloss } = createApp();

    render(
      <GlossProvider gloss={gloss}>
        <Card language="uk">
          <AppSettings />
        </Card>
      </GlossProvider>,
    );

    screen.getByText("Settings");

    await act(() => gloss.language.set("uk"));

    screen.getByText("Налаштування");
    expect(screen.queryByText("Параметри")).toBe(null);
  });

  test("the provider of the app is not the one it needs, and the error says so", () => {
    const { gloss } = createApp();
    const silence = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() =>
      render(
        <GlossProvider gloss={gloss}>
          <Title />
        </GlossProvider>,
      ),
    ).toThrow(
      "Gloss: useGloss was called outside of its <GlossProvider>, the one that createGlossReact made with it.",
    );

    silence.mockRestore();
  });

  test("its settings know its languages", async () => {
    const Languages = () => {
      const { id, all, set } = library.useLanguage();

      return (
        <button onClick={() => set("uk")}>
          {id} of {all.map((language) => language.id).join(", ")}
        </button>
      );
    };

    render(
      <library.GlossProvider gloss={openGloss("en")}>
        <Languages />
      </library.GlossProvider>,
    );

    await act(async () => {
      screen.getByRole("button", { name: "en of en, uk" }).click();
      await Promise.resolve();
    });

    expect(screen.getByRole("button").textContent).toBe("uk of en, uk");
  });
});
