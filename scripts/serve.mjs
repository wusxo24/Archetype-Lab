// Production server: serves the prebuilt bundle with a persistent SQLite file.
import { createServer } from "node:http";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

const { default: worker } = await import("../dist/server/index.js");

const dbPath = process.env.DB_PATH ?? "/data/archetype.db";
mkdirSync(dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL");
const migrations = ["0000_journal", "0001_deduction"];
const applied = db.prepare("PRAGMA user_version").get().user_version;
for (let i = applied; i < migrations.length; i++) {
  db.exec("BEGIN");
  try {
    db.exec(readFileSync(new URL(`../drizzle/${migrations[i]}.sql`, import.meta.url), "utf8"));
    db.exec(`PRAGMA user_version = ${i + 1}`);
    db.exec("COMMIT");
    console.log(`Applied migration ${migrations[i]}`);
  } catch (error) { db.exec("ROLLBACK"); throw error; }
}

const DB = {
  prepare(sql) {
    const statement = db.prepare(sql);
    return {
      bind(...values) {
        return {
          sql, values,
          all: async () => ({ results: statement.all(...values) }),
          first: async () => statement.get(...values) ?? null,
          run: async () => ({ meta: statement.run(...values) }),
        };
      },
    };
  },
  async batch(items) {
    db.exec("BEGIN");
    try {
      const output = items.map(({ sql, values }) => {
        const stmt = db.prepare(sql);
        const rows = stmt.columns().length ? stmt.all(...values) : (stmt.run(...values), []);
        return { results: rows };
      });
      db.exec("COMMIT");
      return output;
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  },
};

const userId = process.env.APP_USER_ID ?? "vps-user";

const server = createServer(async (incoming, outgoing) => {
  try {
    const chunks = [];
    for await (const chunk of incoming) chunks.push(chunk);
    const proto = incoming.headers["x-forwarded-proto"] ?? "http";
    const url = new URL(incoming.url, `${proto}://${incoming.headers.host}`);
    const origin = incoming.headers.origin ? new URL(incoming.headers.origin).origin : url.origin;
    const headers = new Headers();
    for (const [k, v] of Object.entries(incoming.headers)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
    headers.set("oai-authenticated-user-id", userId);
    const req = new Request(new URL(url.pathname + url.search, origin), {
      method: incoming.method, headers,
      body: ["GET", "HEAD"].includes(incoming.method) ? undefined : Buffer.concat(chunks),
    });
    const res = await worker.fetch(req, { DB });
    outgoing.writeHead(res.status, Object.fromEntries(res.headers));
    outgoing.end(Buffer.from(await res.arrayBuffer()));
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500);
    outgoing.end("Request failed");
  }
}).listen(Number(process.env.PORT ?? 3000), "0.0.0.0", () => console.log(`Archetype Lab listening on ${process.env.PORT ?? 3000}`));

for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => server.close(() => { db.close(); process.exit(0); }));
