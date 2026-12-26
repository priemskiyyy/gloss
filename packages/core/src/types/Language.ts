import type { Direction } from "src/types/Direction";
import type { Name } from "src/types/Name";
import type { Status } from "src/types/Status";
import type { Switched } from "src/types/Switched";

/** The language that is shown, for the settings. */
export type Language<Id extends string = string> = {
  id: Id;
  name: Name;
  direction: Direction;
  /** Every language that there is, the source first. */
  all: { id: Id; name: Name }[];
  status: Status<Id>;
  /** Shows another language, and keeps it as a choice. The words come first, and then everything changes at once. It never throws. */
  set: (id: Id) => Promise<Switched>;
};
