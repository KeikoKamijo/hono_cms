import { db } from "./db";
import { collection } from "./db/schema";
import { sql } from "drizzle-orm";
import { auditCreate, auditTouch } from "./db/audit";

// 事前に1件入れて id を固定で持っておく想定。まず素の挙動を見る。
const result = await db
  .insert(collection)
  .values([
    { data: { title: "新規だよ" }, ...auditCreate() },       // id 無し → INSERT
    { id: 1, data: { title: "1番を更新" }, ...auditCreate() }, // id 有り → UPDATE（id=1 が既存なら）
  ])
  .onConflictDoUpdate({
    target: collection.id,
    set: { data: sql`excluded.data`, ...auditTouch() },
  })
  .returning();

console.log(JSON.stringify(result, null, 2));