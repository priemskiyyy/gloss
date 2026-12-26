/** The names of all values in what `Read` found. */
export type NamesIn<Result> = Result extends {
  plain: infer Plain extends string;
  counted: infer Counted extends string;
  moment: infer Moment extends string;
  arm: infer Arm extends [string, string];
  listed: infer Listed extends string;
}
  ? Plain | Counted | Moment | Arm[0] | Listed
  : never;
