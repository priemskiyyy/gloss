import { useGloss, useLanguage } from "@priemskiyyy/gloss-react";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "src/components/Button";
import { record } from "src/gloss";
import { styles } from "src/styles";

const COUNTS = [0, 1, 2, 5, 11, 21, 1.5];
const DAY = 86_400_000;

export const TextsPage = () => {
  const { t, format } = useGloss();
  const { direction } = useLanguage();
  const [now] = useState(Date.now);

  return (
    <View style={[styles.page, { direction }]}>
      <Text role="heading" style={styles.title}>
        {t("Hello {name}", { name: "<b>Ada</b> {name}" })}
      </Text>
      {COUNTS.map((count) => (
        <Text key={count} style={styles.text}>
          {t("{count, plural, one {# apple} other {# apples}} in the basket", {
            count,
          })}
        </Text>
      ))}
      <Text style={styles.text}>
        {t("Read the <link>terms</link>", {
          link: (words) => (
            <Text
              onPress={() => record.add("tapped the link")}
              style={styles.link}
            >
              {words}
            </Text>
          ),
        })}
      </Text>
      <Text style={styles.text}>
        {t("Yesterday was {day}", {
          day: format.date(now - DAY, { dateStyle: "full" }),
        })}
      </Text>
      <Text style={styles.text}>
        {t("You ordered {when}", { when: format.relative(now - DAY) })}
      </Text>
      <Text style={styles.text}>
        {t("It costs {price}", {
          price: format.number(1234.5, { style: "currency", currency: "EUR" }),
        })}
      </Text>
      <Text style={styles.text}>
        {t("{people} are here", {
          people: format.list(["Ada", "Grace", "Linus"]),
        })}
      </Text>
      <View style={styles.row}>
        {/* Translators: The verb on a button, and not the adjective. */}
        <Button
          label={t.as("verb", "Open")}
          onPress={() => record.add("tapped the button")}
        />
      </View>
    </View>
  );
};
