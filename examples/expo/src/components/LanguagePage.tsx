import { useGloss, useLanguage } from "@priemskiyyy/gloss-react";
import { Text, View } from "react-native";
import { Button } from "src/components/Button";
import { record } from "src/gloss";
import { styles } from "src/styles";
import { match } from "ts-pattern";

export const LanguagePage = () => {
  const { t } = useGloss();
  const { id, name, direction, all, status, set } = useLanguage();

  const choose = async (language: typeof id) => {
    const switched = await set(language);

    record.add(`"${language}" is ${switched.status}`);
  };

  return (
    <View style={[styles.page, { direction }]}>
      <Text role="heading" style={styles.title}>
        {t("Settings")}
      </Text>
      <Text style={styles.text}>
        {t("Your language: {language}", { language: name.own })}
      </Text>
      {all.map((language) => (
        <Button
          isSelected={language.id === id}
          key={language.id}
          label={`${language.name.own}, ${language.name.local}`}
          onPress={() => {
            choose(language.id).catch(record.addError);
          }}
        />
      ))}
      <Text aria-label="status" style={styles.text}>
        {match(status)
          .with({ state: "ready" }, () => t("Everything is here"))
          .with({ state: "loading" }, () => t("One moment"))
          .with({ state: "failed" }, () => t("The words did not come"))
          .exhaustive()}
      </Text>
    </View>
  );
};
