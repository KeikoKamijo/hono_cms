import { validator } from "hono-openapi";
import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { collection } from "../db/schema";
import { auditCreate, auditTouch } from "../db/audit";
import { IdParam } from "../schemas/common";
import { reply, createRouter } from "./core";
import { example, createDoc, listDoc, getDoc, updateDoc, deleteDoc } from "./openapi";
import { NotFoundError } from "./errors";
import { Collection, collectionBody, CollectionList, BulkUpsert } from "../schemas/collection";

export const collectionRoutes = createRouter();

// Create
collectionRoutes.post(
  "/collections",
  createDoc(Collection, { description: "collection を作成" }),
  validator("json", example(collectionBody, { data: { title: "サンプル記事" } })),
  async (c) => {
    const [row] = await db
      .insert(collection)
      .values({ ...c.req.valid("json"), ...auditCreate() })
      .returning();
    return reply(c, Collection, row!, 201);
  },
);

// Read（一覧）
collectionRoutes.get(
  "/collections",
  listDoc(CollectionList, { description: "collection 一覧" }),
  async (c) => {
    const rows = await db.select().from(collection);
    return reply(c, CollectionList, rows);
  },
);

// Read（単体）
collectionRoutes.get(
  "/collections/:id",
  getDoc(Collection, { description: "collection 取得" }),
  validator("param", IdParam),
  async (c) => {
    const { id } = c.req.valid("param");
    const [row] = await db.select().from(collection).where(eq(collection.id, id));
    if (!row) throw new NotFoundError();
    return reply(c, Collection, row);
  },
);

// Update（data を差し替え。生成カラム title は再計算される）
collectionRoutes.patch(
  "/collections/:id",
  updateDoc(Collection, { description: "collection 更新" }),
  validator("param", IdParam),
  validator("json", collectionBody),
  async (c) => {
    const { id } = c.req.valid("param");
    const [row] = await db
      .update(collection)
      .set({ ...c.req.valid("json"), ...auditTouch() })
      .where(eq(collection.id, id))
      .returning();
    if (!row) throw new NotFoundError();
    return reply(c, Collection, row);
  },
);

// Bulk Upsert（PK 衝突で振り分け：id 有り→UPDATE / id 無し→INSERT）
collectionRoutes.put(
  "/collections/bulk",
  listDoc(CollectionList, { description: "collection を bulk upsert" }),
  validator("json", BulkUpsert),
  async (c) => {
    const { items } = c.req.valid("json");
    const rows = await db
      .insert(collection)
      .values(items.map((it) => ({ ...it, ...auditCreate() })))
      .onConflictDoUpdate({
        target: collection.id,
        set: { data: sql`excluded.data`, ...auditTouch() },
      })
      .returning();
    return reply(c, CollectionList, rows);
  },
);

// Delete
collectionRoutes.delete(
  "/collections/:id",
  deleteDoc({ description: "collection 削除" }),
  validator("param", IdParam),
  async (c) => {
    const { id } = c.req.valid("param");
    const [row] = await db.delete(collection).where(eq(collection.id, id)).returning();
    if (!row) throw new NotFoundError();
    return c.body(null, 204);
  },
);
