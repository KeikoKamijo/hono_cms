import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { db, collection } from "../db";
import { eq, sql } from "drizzle-orm";

// data(JSONB) は title 必須、その他の任意キーも許可（zod v4 は looseObject）
const CollectionData = z
  .looseObject({ title: z.string() })
  .openapi("CollectionData");

const CreateCollection = z
  .object({ data: CollectionData })
  .openapi("CreateCollection");


const UpsertRow = z
  .object({
    id: z.number().int().optional(),
    data: CollectionData,
  })
  .openapi("UpsertRow");

const BulkUpsert = z
  .object({ items: z.array(UpsertRow) })
  .openapi("BulkUpsert");

const Collection = z
  .object({
    id: z.number().int(),
    data: CollectionData,
    title: z.string().nullable(), // 生成カラム
  })
  .openapi("Collection");

const IdParam = z.object({ id: z.coerce.number().int() });
const NotFound = z.object({ message: z.string() }).openapi("NotFound");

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
  const [row] = await db.insert(collection).values({ data }).returning();
  return c.json(row, 201);
});


// Read（一覧）
const listCollectionsRoute = createRoute({
  method: "get",
  path: "/collections",
  responses: {
    200: {
      content: { "application/json": { schema: z.array(Collection) } },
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
    body: { content: { "application/json": { schema: CreateCollection } } },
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
    .set({ data })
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
      content: { "application/json": { schema: z.array(Collection) } },
      description: "upsert された collection 一覧",
    },
  },
});
collectionRoutes.openapi(bulkUpsertRoute, async (c) => {
  const { items } = c.req.valid("json");
  const rows = await db
    .insert(collection)
    .values(items)
    .onConflictDoUpdate({
      target: collection.id,
      set: { data: sql`excluded.data` },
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
      content: { "application/json": { schema: z.object({ id: z.number().int() }) } },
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