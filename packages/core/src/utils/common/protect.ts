import { isPromise } from "src/utils/common/isPromise";

const complain = (error: unknown) => {
  // Not thrown again on purpose: an uncaught error ends a server.
  console.error("Gloss: a listener failed.", error);
};

/** Runs what an app handed over. When that fails, now or later, the console says so and the app goes on. */
export const protect = (run: () => unknown) => {
  try {
    const answer = run();

    if (isPromise(answer)) {
      // What an app calls a promise may have no `catch`.
      Promise.resolve(answer).catch(complain);
    }
  } catch (error) {
    complain(error);
  }
};
