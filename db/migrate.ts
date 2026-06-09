import { sql } from "drizzle-orm";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api";
import { db } from "./index";
import { schema } from "./schema";

export async function migrate() {
  const prev = await generateDrizzleJson({});
  const cur = await generateDrizzleJson(schema);
  const statements = await generateMigration(prev, cur);

  await db.execute(sql`DROP TABLE IF EXISTS poc_item, poc_collection CASCADE`);
  for (const stmt of statements) {
    await db.execute(sql.raw(stmt));
  }
  console.log("[migrate] tables created");
}