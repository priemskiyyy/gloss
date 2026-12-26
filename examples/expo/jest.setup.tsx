import { jest } from "@jest/globals";
import type * as GlossReact from "@priemskiyyy/gloss-react";
import type {
  RenderHookOptions,
  RenderOptions,
} from "@testing-library/react-native";
import type * as Library from "@testing-library/react-native";
import type { ComponentType, ReactElement, ReactNode } from "react";
import type * as React from "react";
import type * as AppGloss from "src/gloss";

// Every test renders inside of the Gloss of the app, so none has to wrap what it renders.
jest.mock("@testing-library/react-native", () => {
  const { Fragment } = jest.requireActual<typeof React>("react");

  const library = jest.requireActual<typeof Library>(
    "@testing-library/react-native",
  );

  const wrap = (Wrapper: ComponentType<{ children: ReactNode }> = Fragment) =>
    function Words({ children }: { children: ReactNode }) {
      // Only now, as a test may still mock what the Gloss of the app asks for.
      const { GlossProvider } = jest.requireActual<typeof GlossReact>(
        "@priemskiyyy/gloss-react",
      );

      const { gloss } = jest.requireActual<typeof AppGloss>("src/gloss");

      return (
        <GlossProvider gloss={gloss}>
          <Wrapper>{children}</Wrapper>
        </GlossProvider>
      );
    };

  // Not a copy, because `screen` is another one after each render.
  const inside: unknown = Object.create(library, {
    render: {
      value: (element: ReactElement, options: RenderOptions = {}) =>
        library.render(element, { ...options, wrapper: wrap(options.wrapper) }),
    },
    renderHook: {
      value: <Result, Props>(
        hook: (props: Props) => Result,
        options: RenderHookOptions<Props> = {},
      ) =>
        library.renderHook(hook, {
          ...options,
          wrapper: wrap(options.wrapper),
        }),
    },
  });

  return inside;
});
