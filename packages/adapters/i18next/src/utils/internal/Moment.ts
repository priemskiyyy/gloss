/** A date that only a formatter can read. When a text has no style for it, or a wrong one, i18next writes the date as JavaScript does, and only warns. With this one it throws. */
export class Moment extends Date {
  override toString(): string {
    throw new Error("A date has no format here, or one that does not work");
  }
}
