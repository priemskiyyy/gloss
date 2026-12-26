import { useSyncExternalStore } from "react";
import { Share, Text, View } from "react-native";
import { Button } from "src/components/Button";
import { record } from "src/gloss";
import { styles } from "src/styles";
import { measure } from "src/utils/measure";

// It is for whoever tests, so its words are not translated.
export const RecordPage = () => {
  const entries = useSyncExternalStore(
    record.subscribe,
    record.read,
    record.read,
  );

  const text = entries.map(({ time, what }) => `${time} ${what}`).join("\n");

  return (
    <View style={styles.page}>
      <View style={styles.row}>
        <Button
          label="Measure"
          onPress={() => {
            measure().then(record.add, record.addError);
          }}
        />
        <Button
          label="Share"
          onPress={() => {
            Share.share({ message: text }).catch(record.addError);
          }}
        />
      </View>
      <Text aria-label="record" selectable style={styles.record}>
        {text}
      </Text>
    </View>
  );
};
