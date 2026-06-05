import { db, collection } from "./db";
import { sql } from "drizzle-orm";

// 事前に1件入れて id を固定で持っておく想定。まず素の挙動を見る。
const result = await db
  .insert(collection)
  .values([
    { data: { title: "新規だよ" } },              // id 無し → INSERT
    { id: 1, data: { title: "1番を更新" } },        // id 有り → UPDATE（id=1 が既存なら）
  ])
  .onConflictDoUpdate({
    target: collection.id,
    set: { data: sql`excluded.data` },
  })
  .returning();

console.log(JSON.stringify(result, null, 2));