type Entry = { number: number; time: string; what: string };

/** Writes down what happened, for whoever holds the phone. */
export const createRecord = () => {
  const listeners = new Set<() => void>();

  let entries: Entry[] = [];

  const add = (what: string) => {
    const time = new Date().toISOString().slice(11, 23);

    entries = [{ number: entries.length + 1, time, what }, ...entries];
    listeners.forEach((listener) => listener());
  };

  return {
    add,
    addError: (error: unknown) => {
      add(`ERROR ${String(error)}`);
    },
    read: () => entries,
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};
