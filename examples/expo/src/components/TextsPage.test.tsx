import { expect, jest, test } from "@jest/globals";
import { useGloss } from "@priemskiyyy/gloss-react";
import { render, renderHook, screen } from "@testing-library/react-native";
import { TextsPage } from "src/components/TextsPage";

jest.mock("expo-localization", () => ({
  getLocales: () => [{ languageTag: "en-US" }],
}));

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);

// `jest.setup.tsx` brings the provider.
test("a page of the app needs no provider of its own", () => {
  render(<TextsPage />);

  expect(screen.getByText("21 apples in the basket")).toBeOnTheScreen();
});

test("a hook speaks the language of the app too", () => {
  const { result } = renderHook(() => useGloss());

  expect(result.current.t("Hello {name}", { name: "Ada" })).toBe("Hello Ada");
});
