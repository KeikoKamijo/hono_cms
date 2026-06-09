import { pgTable, integer, text, jsonb, serial, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// 全テーブル共通の監査メタカラム（値は app 側で管理 = auditCreate/auditTouch でセット）
// created は作成時必須、updated は作成時 null・更新時にセット
const auditColumns = {
  createdAt: timestamp("created_at", { mode: "string" }).notNull(),
  createdBy: text("created_by").notNull(),
  updatedAt: timestamp("updated_at", { mode: "string" }),
  updatedBy: text("updated_by"),
};

export const collection = pgTable("poc_collection", {
  id: serial("id").primaryKey(),
  data: jsonb("data").$type<{ title: string; [key: string]: unknown }>()
  .notNull(),
  // JSONB -> STORED 生成カラム（INSERT 対象から自動で外れる）
  title: text("title").generatedAlwaysAs(sql`(data->>'title')`),
  ...auditColumns,
});

export const item = pgTable("poc_item", {
  id: serial("id").primaryKey(),
  collectionId: integer("collection_id")
    .notNull()
    .references(() => collection.id),
  payload: jsonb("payload").$type<Record<string, unknown>>(),
  ...auditColumns,
});

export const schema = { collection, item };
