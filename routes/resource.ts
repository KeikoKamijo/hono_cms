import { z } from "@hono/zod-openapi";

/**
 * 共通スキーマ層（薄い抽象化）。
 *
 * スキーマ本体は各リソースで drizzle-zod を「具体テーブル」に対して直接呼び、
 * テーブル定義を単一の真実源とする
 */

/** 全リソース共通: パスの :id（パス/クエリは文字列で来るので number に coerce） */
export const IdParam = z.object({ id: z.coerce.number().int() });

export const DeletedId = z.object({ id: z.number().int() });

export const notFound = (name: string) =>
  z.object({ message: z.string() }).openapi(`${name}NotFound`);

export const PLACEHOLDER_USER = "system";

/** INSERT 時の監査値（created のみ。updated は null のまま） */
export const auditCreate = () => ({
  createdAt: new Date().toISOString(),
  createdBy: PLACEHOLDER_USER,
});

/** UPDATE 時の監査値（updated 側をセット） */
export const auditTouch = () => ({
  updatedAt: new Date().toISOString(),
  updatedBy: PLACEHOLDER_USER,
});
