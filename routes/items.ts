import { validator } from "hono-openapi";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { item } from "../db/schema";
import { auditCreate, auditTouch } from "../db/audit";
import { IdParam } from "../schemas/common";
import { reply, createRouter } from "./core";
import { example, createDoc, listDoc, getDoc, updateDoc, deleteDoc } from "./openapi";
import { NotFoundError } from "./errors";
import { Item, itemBody, UpdateItem, ItemList } from "../schemas/item";

export const itemRoutes = createRouter();

// Create
itemRoutes.post(
  "/items",
  createDoc(Item, { description: "item を作成" }),
  validator("json", example(itemBody, { collectionId: 1, payload: { key: "value" } })),
  async (c) => {
    const [row] = await db
      .insert(item)
      .values({ ...c.req.valid("json"), ...auditCreate() })
      .returning();
    return reply(c, Item, row!, 201);
  },
);

// Read（一覧）
itemRoutes.get(
  "/items",
  listDoc(ItemList, { description: "item 一覧" }),
  async (c) => {
    const rows = await db.select().from(item);
    return reply(c, ItemList, rows);
  },
);

// Read（単体）
itemRoutes.get(
  "/items/:id",
  getDoc(Item, { description: "item 取得" }),
  validator("param", IdParam),
  async (c) => {
    const { id } = c.req.valid("param");
    const [row] = await db.select().from(item).where(eq(item.id, id));
    if (!row) throw new NotFoundError();
    return reply(c, Item, row);
  },
);

// Update（payload を差し替え）
itemRoutes.patch(
  "/items/:id",
  updateDoc(Item, { description: "item 更新" }),
  validator("param", IdParam),
  validator("json", UpdateItem),
  async (c) => {
    const { id } = c.req.valid("param");
    const [row] = await db
      .update(item)
      .set({ ...c.req.valid("json"), ...auditTouch() })
      .where(eq(item.id, id))
      .returning();
    if (!row) throw new NotFoundError();
    return reply(c, Item, row);
  },
);

// Delete
itemRoutes.delete(
  "/items/:id",
  deleteDoc({ description: "item 削除" }),
  validator("param", IdParam),
  async (c) => {
    const { id } = c.req.valid("param");
    const [row] = await db.delete(item).where(eq(item.id, id)).returning();
    if (!row) throw new NotFoundError();
    return c.body(null, 204);
  },
);
