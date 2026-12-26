/** Whether something is an object with names in it, and no list. */
export const isRecord = (
  value: unknown,
): value is { [name: string]: unknown } =>
  typeof value === "object" && value !== null && !Array.isArray(value);
