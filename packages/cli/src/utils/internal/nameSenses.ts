import type { Sense } from "src/types/Sense";
import { compareNames } from "src/utils/internal/compareNames";

/** `title`, `Cart.title`, `Shop.Cart.title` */
const listEnds = (key: string) => {
  const parts = key.split(".");

  return parts.map((_, index) => parts.slice(-1 - index).join("."));
};

const countParts = (name: string) => name.split(".").length;

/** Gives each meaning the shortest end of one of its keys that no other meaning has. */
export const nameSenses = (senses: Sense[]) =>
  senses.map((sense) => {
    const keys = sense.keys.toSorted(compareNames);

    const others = new Set(
      senses
        .filter((one) => one !== sense)
        .flatMap((one) => one.keys.flatMap(listEnds)),
    );

    // `open` next to `Menu.open` has no end of its own, so it is called by its whole key. Nothing else is, as `Menu.open` only gets an end that no other key has.
    const [name = keys.join(" ")] = keys
      .flatMap(listEnds)
      .filter((end) => !others.has(end))
      .sort((one, other) => countParts(one) - countParts(other));

    return { keys, name };
  });
