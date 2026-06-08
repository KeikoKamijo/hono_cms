import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { createSelectSchema, createInsertSchema } from "drizzle-zod";
import { eq } from "drizzle-orm";
import { db, item } from "../db";
import { IdParam, DeletedId, auditCreate, auditTouch, notFound } from "./resource";

const ItemPayload = z.record(z.string(), z.unknown());
const Item = createSelectSchema(item, { payload: ItemPayload.nullable() }).openapi("Item");
const itemInsert = createInsertSchema(item, { payload: ItemPayload.nullish() });
const CreateItem = itemInsert.pick({ collectionId: true, payload: true, status: true }).openapi("CreateItem");
const UpdateItem = itemInsert.pick({ payload: true, status: true }).openapi("UpdateItem");
const ItemList = z.array(Item);
const NotFound = notFound("Item");

export const itemRoutes = new OpenAPIHono();

// Create
const createItemRoute = createRoute({
  method: "post",
  path: "/items",
  request: { body: { content: { "application/json": { schema: CreateItem } } } },
  responses: {
    201: { content: { "application/json": { schema: Item } }, description: "作成された item" },
  },
});
itemRoutes.openapi(createItemRoute, async (c) => {
  const { collectionId, payload } = c.req.valid("json");
  const [row] = await db
    .insert(item)
    .values({ collectionId, payload: payload ?? null, ...auditCreate() })
    .returning();
  return c.json(row, 201);
});

// Read（一覧）
const listItemsRoute = createRoute({
  method: "get",
  path: "/items",
  responses: {
    200: { content: { "application/json": { schema: ItemList } }, description: "item 一覧" },
  },
});
itemRoutes.openapi(listItemsRoute, async (c) => {
  const rows = await db.select().from(item);
  return c.json(rows, 200);
});

// Read（単体）
const getItemRoute = createRoute({
  method: "get",
  path: "/items/{id}",
  request: { params: IdParam },
  responses: {
    200: { content: { "application/json": { schema: Item } }, description: "item" },
    404: { content: { "application/json": { schema: NotFound } }, description: "not found" },
  },
});
itemRoutes.openapi(getItemRoute, async (c) => {
  const { id } = c.req.valid("param");
  const [row] = await db.select().from(item).where(eq(item.id, id));
  if (!row) return c.json({ message: "not found" }, 404);
  return c.json(row, 200);
});

// Update（payload を差し替え）
const updateItemRoute = createRoute({
  method: "patch",
  path: "/items/{id}",
  request: {
    params: IdParam,
    body: { content: { "application/json": { schema: UpdateItem } } },
  },
  responses: {
    200: { content: { "application/json": { schema: Item } }, description: "更新後の item" },
    404: { content: { "application/json": { schema: NotFound } }, description: "not found" },
  },
});
itemRoutes.openapi(updateItemRoute, async (c) => {
  const { id } = c.req.valid("param");
  const { payload } = c.req.valid("json");
  const [row] = await db
    .update(item)
    .set({ payload, ...auditTouch() })
    .where(eq(item.id, id))
    .returning();
  if (!row) return c.json({ message: "not found" }, 404);
  return c.json(row, 200);
});

// Delete
const deleteItemRoute = createRoute({
  method: "delete",
  path: "/items/{id}",
  request: { params: IdParam },
  responses: {
    200: {
      content: { "application/json": { schema: DeletedId } },
      description: "削除した id",
    },
    404: { content: { "application/json": { schema: NotFound } }, description: "not found" },
  },
});
itemRoutes.openapi(deleteItemRoute, async (c) => {
  const { id } = c.req.valid("param");
  const [row] = await db.delete(item).where(eq(item.id, id)).returning();
  if (!row) return c.json({ message: "not found" }, 404);
  return c.json({ id: row.id }, 200);
});