import { pgTable, integer, text, jsonb, serial, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api";
import postgres from "postgres";

const DATABASE_URL = "postgres://poc:poc@127.0.0.1:5432/pocdb";

const client = postgres(DATABASE_URL);
export const db = drizzle(client);


// 公開状態（collection / item 共有の単一 enum 型 = 単一の真実源）
export const contentStatus = pgEnum("content_status", ["draft", "published", "archived"]);

// 全テーブル共通の監査メタカラム（値は app 側で管理 = auditCreate/auditTouch でセット）
// created は作成時必須、updated は作成時 null・更新時にセット
const auditColumns = {
  createdAt: timestamp("created_at", { mode: "string" }).notNull(),
  createdBy: text("created_by").notNull(),
  updatedAt: timestamp("updated_at", { mode: "string" }),
  updatedBy: text("updated_by"),
};

// ---- スキーマ（verify.ts と同一） ----
export const collection = pgTable("poc_collection", {
  id: serial("id").primaryKey(),
  data: jsonb("data").$type<{ title: string; [key: string]: unknown }>()
  .notNull(),
  // JSONB -> STORED 生成カラム（INSERT 対象から自動で外れる）
  title: text("title").generatedAlwaysAs(sql`(data->>'title')`),
  status: contentStatus("status").notNull().default("draft"),
  ...auditColumns,
});

export const item = pgTable("poc_item", {
  id: serial("id").primaryKey(),
  collectionId: integer("collection_id")
    .notNull()
    .references(() => collection.id),
  payload: jsonb("payload").$type<Record<string, unknown>>(),
  status: contentStatus("status").notNull().default("draft"),
  ...auditColumns,
});

export const schema = { collection, item };


export async function migrate(){
  const prev = await generateDrizzleJson({})
  const cur = await generateDrizzleJson(schema)
  const statements = await generateMigration(prev, cur)

  await db.execute(sql`DROP TABLE IF EXISTS poc_item, poc_collection CASCADE`);
  await db.execute(sql`DROP TYPE IF EXISTS content_status CASCADE`); // enum 型はテーブル削除では消えない
  for (const stmt of statements) {
    await db.execute(sql.raw(stmt));
  }
  console.log("[migrate] tables created");
}