import { createGate } from "src/laws/createGate.fixture";
import type { GlossError } from "src/utils/GlossError";
import { createKeeper } from "src/utils/internal/createKeeper";
import { describe, expect, test, vi } from "vitest";

describe("createKeeper", () => {
  test("a slow store never gets an older choice after a newer one", async () => {
    const written: string[] = [];
    const slow = createGate();

    const { keep } = createKeeper(
      {
        getItem: () => null,
        setItem: async (_, language) => {
          await slow.wait;
          written.push(language);
        },
      },
      () => {},
    );

    const all = [keep("uk"), Promise.resolve().then(() => keep("de"))];

    await Promise.resolve();
    all.push(keep("pl"));
    slow.open();
    await Promise.all(all);

    expect(written.at(-1)).toBe("pl");
    expect(written).not.toContain("de");
  });

  test("a store that breaks is told, and nothing else happens", async () => {
    const tell = vi.fn<(error: GlossError) => void>();

    const full = () => {
      throw new Error("full");
    };

    const { keep } = createKeeper({ getItem: full, setItem: full }, tell);

    await keep("uk");

    expect(tell).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ code: "storage-failed", language: "uk" }),
    );
  });

  test("without a store nothing is kept", async () => {
    const tell = vi.fn<(error: GlossError) => void>();
    const { read, keep } = createKeeper(undefined, tell);

    await keep("uk");

    expect(read()).toBe(undefined);
    expect(tell).not.toHaveBeenCalled();
  });
});
