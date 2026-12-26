// Any other word takes the form `other`. The editor still offers those that have a form of their own.
type AnyWord = string & { [Key in never]: 1 };

type ArmValue<Arm extends string> =
  | Exclude<Arm, "other">
  | AnyWord
  | (Extract<Arm, "true" | "false"> extends never ? never : boolean);

/** What a value may be, by the way the text uses it. */
export type ValueIn<Result, Name extends string> = Name extends Extract<
  Result,
  { counted: string }
>["counted"]
  ? number
  : Name extends Extract<Result, { arm: [string, string] }>["arm"][0]
    ? ArmValue<
        Extract<
          Extract<Result, { arm: [string, string] }>["arm"],
          [Name, string]
        >[1]
      >
    : Name extends Extract<Result, { moment: string }>["moment"]
      ? Date | number
      : Name extends Extract<Result, { listed: string }>["listed"]
        ? string[]
        : string | number;
