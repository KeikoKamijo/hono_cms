import { z } from "zod";

/* ───────── 全リソース共通スキーマ ───────── */

/** パスの :id（パスは文字列で来るので number に coerce） */
export const IdParam = z.object({ id: z.coerce.number().int() });

/** 404 ボディ */
export const NotFoundBody = z.object({ message: z.string() });