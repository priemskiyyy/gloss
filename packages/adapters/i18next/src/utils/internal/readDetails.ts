type Details = { res: string; exactUsedKey: string };

/** i18next types a detailed answer by the keys of the app, which an adapter cannot know. */
export function readDetails(answer: unknown): Details;

export function readDetails(answer: unknown): unknown {
  return answer;
}
