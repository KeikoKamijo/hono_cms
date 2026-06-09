import { Hono } from "hono";
import { z } from "zod";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

/**
 * ルーティングの土台（Hono プラミングのみ）。
 *
 * - スキーマは各リソースで drizzle-zod を具体テーブルに直接呼んで派生（schemas/*）
 * - ルートは各リソースで Hono + hono-openapi（describeRoute / validator）を直書き
 * - 監査値は db/audit.ts、共通スキーマは schemas/common.ts、
 *   OpenAPI doc ヘルパーは routes/openapi.ts、エラーは routes/errors.ts に分離
 */

/* ───────── ルーター ───────── */

/**
 * リソース用ルーターを生成する。
 * 全ルーター共通の設定を足すならここに集約する。
 */
export const createRouter = () => new Hono();

/* ───────── 返り値の型を zod で縛る ───────── */

/**
 * c.json を zod スキーマで型チェックして返す。
 * data は z.infer<S> に一致必須（schema は型付けにのみ使用）。
 * describeRoute がドキュメント専用で返り値を縛らないぶんを、ここで補う。
 */
export const reply = <S extends z.ZodType>(
  c: Context,
  schema: S,
  data: z.infer<S>,
  status: ContentfulStatusCode = 200,
) => c.json(data, status);
