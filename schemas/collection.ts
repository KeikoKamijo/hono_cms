import { z } from "zod";
import { createSelectSchema, createInsertSchema } from "drizzle-zod";
import { collection } from "../db/schema";

// data(JSONB) は title 必須、その他の任意キーも許可（zod v4 は looseObject）
// $type は TS のみで Zod に推論できないため、JSONB の中身はここで手書きして差し込む。
const CollectionData = z.looseObject({ title: z.string() });

// テーブル定義を単一の真実源に、drizzle-zod でスキーマを派生
export const Collection = createSelectSchema(collection, { data: CollectionData });
const collectionInsert = createInsertSchema(collection, { data: CollectionData });
export const collectionBody = collectionInsert.pick({ data: true });
export const CollectionList = z.array(Collection);
const UpsertRow = collectionInsert.pick({ id: true, data: true });
export const BulkUpsert = z.object({ items: z.array(UpsertRow) });
