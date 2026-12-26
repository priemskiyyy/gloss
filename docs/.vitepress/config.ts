import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";

const repository = "https://github.com/priemskiyyy/gloss";
const site = "https://priemskiyyy.github.io/gloss/";

const description =
  "Translations for React, React Native and servers, without keys and without a build plugin. Values are typed from the text itself, and nobody ever sees code.";

const sidebar = [
  { text: "What Gloss is", link: "/" },
  { text: "Getting started", link: "/getting-started" },
  { text: "Writing texts", link: "/texts" },
  { text: "React", link: "/react" },
  { text: "Phones", link: "/phones" },
  { text: "Servers", link: "/servers" },
  { text: "In a library", link: "/libraries" },
  { text: "Commands", link: "/commands" },
  { text: "An app with keys", link: "/keys" },
  { text: "Adapters", link: "/adapters" },
  { text: "Testing", link: "/testing" },
  { text: "Troubleshooting", link: "/troubleshooting" },
  { text: "What was checked", link: "/verification" },
];

const writeForAgents = async (from: string, to: string) => {
  const pages = await Promise.all(
    sidebar.map(async ({ link, text }) => {
      const file = link === "/" ? "/index" : link;
      const source = await readFile(path.join(from, `${file}.md`), "utf8");
      const [, summary = ""] = source.match(/^description: "(.+)"$/m) ?? [];

      return { text, summary, source, url: `${site}${link.slice(1)}` };
    }),
  );

  const list = pages.map(
    ({ summary, text, url }) => `- [${text}](${url}): ${summary}`,
  );

  await writeFile(
    path.join(to, "llms.txt"),
    ["# Gloss", `> ${description}`, "## Docs", list.join("\n"), ""].join(
      "\n\n",
    ),
  );
  await writeFile(
    path.join(to, "llms-full.txt"),
    pages.map(({ source, url }) => `<!-- ${url} -->\n${source}`).join("\n\n"),
  );
};

export default defineConfig({
  // The site is served from a GitHub Pages project path, locally as well as deployed.
  base: "/gloss/",
  lang: "en-US",
  title: "Gloss",
  description,
  head: [
    [
      "link",
      { rel: "icon", type: "image/svg+xml", href: "/gloss/favicon.svg" },
    ],
    ["meta", { name: "theme-color", content: "#0f766e" }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "Gloss" }],
  ],
  sitemap: { hostname: site },
  markdown: {
    config: ({ renderer }) => {
      const { code_inline: render } = renderer.rules;

      if (render === undefined) {
        throw new Error("markdown-it has another way to write code");
      }

      // i18next writes a value as `{{name}}`, and so does Vue.
      renderer.rules.code_inline = (...given) =>
        render(...given).replace("<code", "<code v-pre");
    },
  },
  vite: {
    resolve: {
      alias: { src: fileURLToPath(new URL(".", import.meta.url)) },
    },
  },
  transformHead: ({ pageData }) => {
    const page = pageData.relativePath
      .replace(/\.md$/, "")
      .replace(/^index$/, "");

    const url = `${site}${page}`;

    return [
      ["link", { rel: "canonical", href: url }],
      ["meta", { property: "og:url", content: url }],
      ["meta", { property: "og:title", content: pageData.title }],
      ["meta", { property: "og:description", content: pageData.description }],
    ];
  },
  buildEnd: async ({ outDir, srcDir }) => {
    await writeFile(
      path.join(outDir, "robots.txt"),
      `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n`,
    );
    await writeForAgents(srcDir, outDir);
  },
  cleanUrls: true,
  themeConfig: {
    logo: { src: "/favicon.svg", alt: "" },
    socialLinks: [{ icon: "github", link: repository }],
    editLink: { pattern: `${repository}/edit/main/docs/:path` },
    sidebar,
    search: { provider: "local" },
    outline: { level: [2, 3] },
    footer: { message: "Released under the MIT License." },
  },
});
