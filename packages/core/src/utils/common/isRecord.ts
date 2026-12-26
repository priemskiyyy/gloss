/** Whether somebody may ask it for a property by name. A list is none. */
export const isRecord = (
  value: unknown,
): value is { [name: string]: unknown } =>
  typeof value === "object" && value !== null && !Array.isArray(value);
