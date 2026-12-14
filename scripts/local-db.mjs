import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";

export function createLocalDatabase() {
  const db = new DatabaseSync(":memory:");
  for (const name of ["0000_journal", "0001_deduction"]) {
    db.exec(readFileSync(new URL(`../drizzle/${name}.sql`, import.meta.url), "utf8"));
  }
  return {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        bind(...values) {
          return {
            sql, values,
            all: async () => ({results: statement.all(...values)}),
            first: async () => statement.get(...values) ?? null,
            run: async () => ({meta: statement.run(...values)}),
          };
        },
      };
    },
    async batch(items) {
      db.exec("BEGIN");
      try {
        const output=items.map(({sql,values})=>{
          const stmt=db.prepare(sql);
          const rows=stmt.columns().length?stmt.all(...values):(stmt.run(...values),[]);
          return {results:rows};
        });
        db.exec("COMMIT");
        return output;
      }catch(error){db.exec("ROLLBACK");throw error;}
    },
  };
}
