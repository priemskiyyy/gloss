import { Gloss } from "@priemskiyyy/gloss";
import { lingui } from "@priemskiyyy/gloss-lingui";
import { GlossProvider } from "@priemskiyyy/gloss-react";

const own = new Gloss({ source: "en", adapter: lingui(), languages: {} });

// Alone in a program, as nobody has registered a Gloss there.
export const app = <GlossProvider gloss={own}>Hi</GlossProvider>;
