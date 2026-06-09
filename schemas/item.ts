import { z } from "zod";
import { createSelectSchema, createInsertSchema } from "drizzle-zod";
import { item } from "../db/schema";

const ItemPayload = z.record(z.string(), z.unknown());
export const Item = createSelectSchema(item, { payload: ItemPayload.nullable() });
const itemInsert = createInsertSchema(item, { payload: ItemPayload.nullish() });
export const itemBody = itemInsert.pick({ collectionId: true, payload: true });
export const UpdateItem = itemBody.partial();
export const ItemList = z.array(Item);