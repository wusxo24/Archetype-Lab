import { createServer } from "node:http";
import { createLocalDatabase } from "./local-db.mjs";
import "./build.mjs";

const { default: worker } = await import("../dist/server/index.js");
const DB = createLocalDatabase();

createServer(async (incoming, outgoing) => {
  try {
    const chunks = [];
    for await (const chunk of incoming) chunks.push(chunk);
    const url = new URL(incoming.url, "http://" + incoming.headers.host);
    const origin = incoming.headers.origin ? new URL(incoming.headers.origin).origin : url.origin;
    const headers = new Headers(incoming.headers);
    headers.set("oai-authenticated-user-id", "local-preview");
    const req = new Request(new URL(url.pathname + url.search, origin), {
      method: incoming.method, headers,
      body: ["GET", "HEAD"].includes(incoming.method) ? undefined : Buffer.concat(chunks),
    });
    const res = await worker.fetch(req, {DB});
    outgoing.writeHead(res.status, Object.fromEntries(res.headers));
    outgoing.end(Buffer.from(await res.arrayBuffer()));
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500);
    outgoing.end("Preview request failed");
  }
}).listen(Number(process.env.PORT ?? 3000), "0.0.0.0", () => console.log("Archetype Lab preview ready"));
