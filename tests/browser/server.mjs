import { createServer as createHttpServer } from "node:http";
import { fileURLToPath, URL } from "node:url";
import { transformAsync } from "@babel/core";
import { createServer } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));

// The real one. It remembers what a component made for as long as nothing changed that it read, and a `t` that stays the same would keep the old language on the page.
const reactCompiler = {
  name: "react-compiler",
  enforce: "pre",
  transform: async (code, file) => {
    if (!/\/tests\/browser\/src\/[\w/]+\.tsx$/.test(file)) {
      return null;
    }

    const compiled = await transformAsync(code, {
      filename: file,
      babelrc: false,
      configFile: false,
      sourceMaps: true,
      parserOpts: { plugins: ["typescript", "jsx"] },
      plugins: [
        ["babel-plugin-react-compiler", { panicThreshold: "all_errors" }],
      ],
    });

    return { code: compiled.code, map: compiled.map };
  },
};

const vite = await createServer({
  root,
  configFile: false,
  appType: "custom",
  // Nothing is edited while the tests run, and a reload would end one in the middle.
  server: { middlewareMode: true, hmr: false, watch: null },
  resolve: { alias: { src: `${root}src` } },
  plugins: [reactCompiler],
});

const createPage = ({ language, direction, body }) => `<!doctype html>
<html lang="${language}" dir="${direction}">
  <head><title>Gloss</title><link rel="icon" href="data:," /></head>
  <body>
    <div id="root">${body}</div>
    <script type="module" src="/src/client.tsx"></script>
  </body>
</html>`;

// Renders on the server for real, so that the page in the browser has something to match.
const answer = async (request, response) => {
  const { render } = await vite.ssrLoadModule("/src/server.tsx");

  const page = await render({
    cookies: request.headers.cookie ?? "",
    wanted: request.headers["accept-language"] ?? null,
  });

  response.setHeader("content-type", "text/html; charset=utf-8");
  response.end(await vite.transformIndexHtml(request.url, createPage(page)));
};

createHttpServer((request, response) => {
  vite.middlewares(request, response, () => {
    answer(request, response).catch((error) => {
      response.statusCode = 500;
      response.end(String(error));
    });
  });
}).listen(4174, "127.0.0.1");
