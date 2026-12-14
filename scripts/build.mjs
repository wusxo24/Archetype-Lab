import { mkdir, readFile, readdir } from "node:fs/promises";
import { build as vite, loadEnv } from "vite";
import { build as bundle } from "esbuild";

const types = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8",
  mjs: "text/javascript; charset=utf-8", js:"text/javascript; charset=utf-8", svg: "image/svg+xml",
  webp: "image/webp", woff2: "font/woff2", woff:"font/woff",
};
async function collect(directory, prefix = "") {
  const assets = [];
  for (const item of await readdir(directory, {withFileTypes: true})) {
    const path = directory + "/" + item.name;
    const route = prefix + "/" + item.name;
    if (item.isDirectory()) {
      assets.push(...await collect(path, route));
      continue;
    }
    const extension = item.name.split(".").at(-1);
    if (!types[extension]) continue;
    const content = await readFile(path);
    const binary = ["webp","woff2","woff"].includes(extension);
    assets.push([route === "/index.html" ? "/" : route, {type: types[extension], body: content.toString(binary ? "base64" : "utf8"), binary}]);
  }
  return assets;
}
await vite({logLevel:"warn"});
const model = (await readFile("web/model.mjs", "utf8")).replaceAll("export ", "");
const supabaseUrl = loadEnv("production", process.cwd()).VITE_SUPABASE_URL;
const connectSource = supabaseUrl ? ` connect-src 'self' ${new URL(supabaseUrl).origin};` : "";
const worker = (await readFile("worker.mjs", "utf8"))
  .replace("export default {","const previousWorker = {")
  .replace("object-src 'none';", `object-src 'none';${connectSource}`);
const assets = Object.fromEntries(await collect("dist/client"));
await mkdir("dist/server", {recursive: true});
const input=`
import { rpgApi } from "./server/rpg.ts";
const assets = ${JSON.stringify(assets)};
${model}
${worker}
export default { async fetch(request, env) {
  return new URL(request.url).pathname === "/api/rpg" ? rpgApi(request,env) : previousWorker.fetch(request,env);
} };
`;
await bundle({stdin:{contents:input,loader:"js",resolveDir:process.cwd()},bundle:true,platform:"browser",format:"esm",outfile:"dist/server/index.js",target:"es2023"});
