import { useGloss, useLanguage } from "@priemskiyyy/gloss-react";
import type { T } from "@priemskiyyy/gloss-react";

const greet = (name: string, t: T) => t("Hello {name}", { name });

export const Page = ({ days }: { days: number }) => {
  const { t, format } = useGloss();
  const { id, name, direction } = useLanguage();

  return (
    <main lang={id} dir={direction} title={name.local}>
      <h1>{greet("Ada", t)}</h1>
      <p>
        {t("{count, plural, one {# day} other {# days}}", { count: days })},{" "}
        {format.number(12.5, { style: "currency", currency: "EUR" })}
      </p>
      <p>
        {t("Read the <link>terms</link>", {
          link: (words) => <a href="/terms">{words}</a>,
        })}
      </p>
    </main>
  );
};
