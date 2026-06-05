import { pgTable, integer, text, jsonb, serial } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api";
import postgres from "postgres";

const DATABASE_URL = "postgres://poc:poc@127.0.0.1:5432/pocdb";

const client = postgres(DATABASE_URL);
export const db = drizzle(client);


// ---- スキーマ（verify.ts と同一） ----
export const collection = pgTable("poc_collection", {
  id: serial("id").primaryKey(),
  data: jsonb("data").$type<{ title: string; [key: string]: unknown }>()
  .notNull(),
  // JSONB -> STORED 生成カラム（INSERT 対象から自動で外れる）
  title: text("title").generatedAlwaysAs(sql`(data->>'title')`),
});

export const item = pgTable("poc_item", {
  id: serial("id").primaryKey(),
  collectionId: integer("collection_id")
    .notNull()
    .references(() => collection.id),
  payload: jsonb("payload").$type<Record<string, unknown>>(),
});

export const schema = { collection, item };


export async function migrate(){
  const prev = await generateDrizzleJson({})
  const cur = await generateDrizzleJson(schema)
  const statements = await generateMigration(prev, cur)

  await db.execute(sql`DROP TABLE IF EXISTS poc_item, poc_collection CASCADE`);
  for (const stmt of statements) {
    await db.execute(sql.raw(stmt));
  }
  console.log("[migrate] tables created");
}