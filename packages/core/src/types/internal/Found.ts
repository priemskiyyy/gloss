/** What a text asks for, as unions of names. */
export type Found<
  Plain extends string = never,
  Counted extends string = never,
  Moment extends string = never,
  Arm extends [name: string, arm: string] = never,
  Listed extends string = never,
> = {
  /** `{name}` */
  plain: Plain;
  /** `{count, plural, …}` and `{price, number}` */
  counted: Counted;
  /** `{at, date}` */
  moment: Moment;
  /** `{role, select, owner {…} other {…}}` gives `["role", "owner"]`. */
  arm: Arm;
  /** `{{names, list}}`, which only i18next has. */
  listed: Listed;
};
