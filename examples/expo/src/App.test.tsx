import { beforeEach, expect, jest, test } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Share } from "react-native";
import { App } from "src/App";
import { gloss } from "src/gloss";

const mockDevice = { locales: [{ languageTag: "uk-UA" }] };

jest.mock("expo-localization", () => ({
  getLocales: () => mockDevice.locales,
}));

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);

const network = jest.spyOn(globalThis, "fetch");

const press = (name: string | RegExp) =>
  act(async () => {
    fireEvent.press(screen.getByRole("button", { name }));
  });

beforeEach(async () => {
  network.mockResolvedValue(new Response());
  await act(() => gloss.start());
  render(<App />);
});

test("it speaks the language of the phone, with its plurals and its names", async () => {
  for (const words of [
    "Привіт, <b>Ada</b> {name}",
    "0 яблук в кошику",
    "1 яблуко в кошику",
    "2 яблука в кошику",
    "21 яблуко в кошику",
    "1,5 яблука в кошику",
    "Прочитайте умови",
    "Тут Ada, Grace і Linus",
  ]) {
    expect(screen.getByText(words)).toBeOnTheScreen();
  }

  // Each version of ICU writes "yesterday" in its own way.
  expect(screen.getByText(/^Ви замовили [ву]чора$/)).toBeOnTheScreen();

  await press("Language");
  expect(screen.getByText("Ваша мова: Українська")).toBeOnTheScreen();
  expect(
    screen.getByRole("button", { name: "Deutsch, Німецька" }),
  ).toBeOnTheScreen();
});

test("a switch without a network fails, and the second one works and is kept", async () => {
  network.mockRejectedValueOnce(new Error("offline"));

  await press("Language");
  await press(/^Deutsch/);
  expect(screen.getByLabelText("status")).toHaveTextContent("Слова не прийшли");

  await press(/^Deutsch/);
  expect(screen.getByRole("heading")).toHaveTextContent("Einstellungen");
  expect(await AsyncStorage.getItem("gloss.language")).toBe("de");
});

test("words that somebody broke are shown in English, and the record tells of them", async () => {
  await press("Language");
  await press(/^Français/);
  expect(screen.getByRole("heading")).toHaveTextContent("Settings");

  await press("Texts");
  expect(screen.getByText("5 apples in the basket")).toBeOnTheScreen();
  expect(screen.getByText("Read the terms")).toBeOnTheScreen();

  const share = jest
    .spyOn(Share, "share")
    .mockResolvedValue({ action: "sharedAction", activityType: undefined });

  await press("Record");
  await press("Measure");
  await press("Share");

  expect(share.mock.lastCall?.[0]).toEqual({
    message: expect.stringMatching(
      /4,000 texts: .* ms to switch.*text-broken fr/s,
    ),
  });
});

test("longer words and words from right to left are there to look at", async () => {
  await press("Long");
  expect(screen.getAllByText(/^\[.*~\]$/).length).toBeGreaterThan(7);

  await press("Mirrored");
  expect(screen.getAllByText(/\u202E/).length).toBeGreaterThan(7);
});
