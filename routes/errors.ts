import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";

/* ───────── API エラー ───────── */

/**
 * アプリ共通の API エラー基底クラス。
 * handler 内で throw すると app.onError（下の handleError）が
 * status と message を JSON（{ message }）に変換して返す。
 * 新しいエラー種別はこれを継承して足す。
 */
export class ApiError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** 404: リソースが存在しない */
export class NotFoundError extends ApiError {
  constructor(message = "not found") {
    super(404, message);
  }
}

/* ───────── 集約エラーハンドラ ───────── */

/**
 * app.onError に渡す共通ハンドラ。
 * - ApiError … 宣言した status / message を {message} で返す
 * - HTTPException … Hono 標準のレスポンスをそのまま返す
 * - それ以外 … 500（詳細はログのみ、レスポンスには出さない）
 */
export const handleError: ErrorHandler = (err, c) => {
  if (err instanceof ApiError) {
    return c.json({ message: err.message }, err.status);
  }
  if (err instanceof HTTPException) {
    return err.getResponse();
  }
  console.error(err);
  return c.json({ message: "internal server error" }, 500);
};
