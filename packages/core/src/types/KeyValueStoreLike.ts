/** Keeps what somebody chose. `localStorage`, AsyncStorage and `expo-sqlite/kv-store` fit as they are. */
export type KeyValueStoreLike = {
  getItem: (
    key: string,
  ) => string | null | undefined | Promise<string | null | undefined>;
  setItem: (key: string, value: string) => unknown;
};
