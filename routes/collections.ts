import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { createSelectSchema, createInsertSchema } from "drizzle-zod";
import { db, collection } from "../db";
import { eq, sql } from "drizzle-orm";
import { IdParam, DeletedId, auditCreate, auditTouch, notFound } from "./resource";

// data(JSONB) は title 必須、その他の任意キーも許可（zod v4 は looseObject）
// $type は TS のみで Zod に推論できないため、JSONB の中身はここで手書きして差し込む。
const CollectionData = z
  .looseObject({ title: z.string() })
  .openapi("CollectionData");

const Collection = createSelectSchema(collection, { data: CollectionData }).openapi("Collection");
const collectionInsert = createInsertSchema(collection, { data: CollectionData });
const collectionBody = collectionInsert.pick({ data: true, status: true });
const CreateCollection = collectionBody.openapi("CreateCollection");
const UpdateCollection = collectionBody.openapi("UpdateCollection"); // immutable 列なし
const CollectionList = z.array(Collection);
const NotFound = notFound("Collection");
const UpsertRow = collectionInsert.pick({ id: true, data: true, status: true }).openapi("UpsertRow");
const BulkUpsert = z
  .object({ items: z.array(UpsertRow) })
  .openapi("BulkUpsert");

export const collectionRoutes = new OpenAPIHono();

const createCollectionRoute = createRoute({
  method: "post",
  path: "/collections",
  request: {
    body: {
      content: { "application/json": { schema: CreateCollection } },
    },
  },
  responses: {
    201: {
      content: { "application/json": { schema: Collection } },
      description: "作成された collection（生成カラム title 付き）",
    },
  },
});

collectionRoutes.openapi(createCollectionRoute, async (c) => {
  const { data } = c.req.valid("json");
  const [row] = await db
    .insert(collection)
    .values({ data, ...auditCreate() })
    .returning();
  return c.json(row, 201);
});


// Read（一覧）
const listCollectionsRoute = createRoute({
  method: "get",
  path: "/collections",
  responses: {
    200: {
      content: { "application/json": { schema: CollectionList } },
      description: "collection 一覧",
    },
  },
});
collectionRoutes.openapi(listCollectionsRoute, async (c) => {
  const rows = await db.select().from(collection);
  return c.json(rows, 200);
});

// Read（単体）
const getCollectionRoute = createRoute({
  method: "get",
  path: "/collections/{id}",
  request: { params: IdParam },
  responses: {
    200: { content: { "application/json": { schema: Collection } }, description: "collection" },
    404: { content: { "application/json": { schema: NotFound } }, description: "not found" },
  },
});
collectionRoutes.openapi(getCollectionRoute, async (c) => {
  const { id } = c.req.valid("param");
  const [row] = await db.select().from(collection).where(eq(collection.id, id));
  if (!row) return c.json({ message: "not found" }, 404);
  return c.json(row, 200);
});

// Update（data を差し替え。生成カラム title は再計算される）
const updateCollectionRoute = createRoute({
  method: "patch",
  path: "/collections/{id}",
  request: {
    params: IdParam,
    body: { content: { "application/json": { schema: UpdateCollection } } },
  },
  responses: {
    200: { content: { "application/json": { schema: Collection } }, description: "更新後の collection" },
    404: { content: { "application/json": { schema: NotFound } }, description: "not found" },
  },
});
collectionRoutes.openapi(updateCollectionRoute, async (c) => {
  const { id } = c.req.valid("param");
  const { data } = c.req.valid("json");
  const [row] = await db
    .update(collection)
    .set({ data, ...auditTouch() })
    .where(eq(collection.id, id))
    .returning();
  if (!row) return c.json({ message: "not found" }, 404);
  return c.json(row, 200);
});

// Bulk Upsert（PK 衝突で振り分け：id 有り→UPDATE / id 無し→INSERT）
const bulkUpsertRoute = createRoute({
  method: "put",
  path: "/collections/bulk",
  request: {
    body: { content: { "application/json": { schema: BulkUpsert } } },
  },
  responses: {
    200: {
      content: { "application/json": { schema: CollectionList } },
      description: "upsert された collection 一覧",
    },
  },
});
collectionRoutes.openapi(bulkUpsertRoute, async (c) => {
  const { items } = c.req.valid("json");
  const rows = await db
    .insert(collection)
    .values(items.map((it) => ({ ...it, ...auditCreate() })))
    .onConflictDoUpdate({
      target: collection.id,
      set: { data: sql`excluded.data`, ...auditTouch() },
    })
    .returning();
  return c.json(rows, 200);
})

// Delete
const deleteCollectionRoute = createRoute({
  method: "delete",
  path: "/collections/{id}",
  request: { params: IdParam },
  responses: {
    200: {
      content: { "application/json": { schema: DeletedId } },
      description: "削除した id",
    },
    404: { content: { "application/json": { schema: NotFound } }, description: "not found" },
  },
});


collectionRoutes.openapi(deleteCollectionRoute, async (c) => {
  const { id } = c.req.valid("param");
  const [row] = await db.delete(collection).where(eq(collection.id, id)).returning();
  if (!row) return c.json({ message: "not found" }, 404);
  return c.json({ id: row.id }, 200);
});