import { GlossProvider } from "@priemskiyyy/gloss-react";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Button } from "src/components/Button";
import { LanguagePage } from "src/components/LanguagePage";
import { RecordPage } from "src/components/RecordPage";
import { TextsPage } from "src/components/TextsPage";
import { gloss, pseudos } from "src/gloss";
import { styles } from "src/styles";
import { match } from "ts-pattern";

type Page = "Texts" | "Long" | "Mirrored" | "Language" | "Record";

const PAGES: Page[] = ["Texts", "Long", "Mirrored", "Language", "Record"];

export const App = () => {
  const [page, setPage] = useState<Page>("Texts");

  return (
    <View style={styles.app}>
      <View style={styles.tabs}>
        {PAGES.map((option) => (
          <Button
            isSelected={option === page}
            key={option}
            label={option}
            onPress={() => setPage(option)}
          />
        ))}
      </View>
      <ScrollView>
        <GlossProvider gloss={gloss}>
          {match(page)
            .with("Texts", () => <TextsPage />)
            .with("Long", () => (
              <GlossProvider gloss={pseudos.long}>
                <TextsPage />
              </GlossProvider>
            ))
            .with("Mirrored", () => (
              <GlossProvider gloss={pseudos.mirrored}>
                <TextsPage />
              </GlossProvider>
            ))
            .with("Language", () => <LanguagePage />)
            .with("Record", () => <RecordPage />)
            .exhaustive()}
        </GlossProvider>
      </ScrollView>
    </View>
  );
};
