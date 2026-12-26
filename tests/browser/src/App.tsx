import { useGloss, useLanguage } from "@priemskiyyy/gloss-react";
import { Profiler, useState } from "react";
import { seen } from "src/seen";

const Days = ({ days }: { days: number }) => {
  const { t } = useGloss();

  return (
    <li data-text>
      {t("{count, plural, one {# day} other {# days}}", { count: days })}
    </li>
  );
};

const Greeting = () => {
  const { t, format } = useGloss();
  const [name, setName] = useState("Ada");

  return (
    <header>
      <h1 data-text>{t("Hello {name}", { name })}</h1>
      <input
        aria-label="name"
        value={name}
        onChange={({ target }) => {
          setName(target.value);
        }}
      />
      <p data-text>
        {t("Read the <link>terms</link>", {
          link: (words) => <a href="/terms">{words}</a>,
        })}
      </p>
      <p data-text>
        {t("Since {at}", {
          at: format.date(Date.UTC(2027, 0, 10), {
            dateStyle: "long",
            timeZone: "UTC",
          }),
        })}
      </p>
    </header>
  );
};

const Settings = () => {
  const { t } = useGloss();
  const { id, name, direction, all, status, set } = useLanguage();

  return (
    <nav dir={direction}>
      <h2 data-text>{t("Settings")}</h2>
      <output aria-label="language">{`${id} ${status.state}`}</output>
      <output aria-label="name of the language">{name.own}</output>
      {all.map((language) => (
        <button
          key={language.id}
          title={language.name.local}
          onClick={() => set(language.id)}
        >
          {language.name.own}
        </button>
      ))}
    </nav>
  );
};

const count = (id: string) => {
  seen.renders[id] = (seen.renders[id] ?? 0) + 1;
};

export const App = () => (
  <main>
    <Profiler id="greeting" onRender={count}>
      <Greeting />
    </Profiler>
    <Profiler id="days" onRender={count}>
      <ul>
        {[1, 2, 5].map((days) => (
          <Days key={days} days={days} />
        ))}
      </ul>
    </Profiler>
    <Settings />
  </main>
);
