import { test, expect, describe } from "bun:test";
import { Hono } from "hono";
import { ApiError, NotFoundError, handleError } from "./errors";
import { createRouter } from "./core";

describe("NotFoundError", () => {
  // 契約: status=404、既定 message="not found"、name はクラス名
  test("404 / 既定メッセージ / ApiError を継承", () => {
    const e = new NotFoundError();
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(404);
    expect(e.message).toBe("not found");
    expect(e.name).toBe("NotFoundError");
  });

  test("message を上書きできる", () => {
    expect(new NotFoundError("collection なし").message).toBe("collection なし");
  });
});

describe("handleError (app.onError)", () => {
  // 本番と同じ構造: サブルーターを route() でマウントし、throw が
  // 親 app の onError に伝播して {message} JSON になることを保証する。
  const sub = createRouter();
  sub.get("/boom", () => {
    throw new NotFoundError();
  });
  sub.get("/unknown", () => {
    throw new Error("想定外");
  });

  const app = new Hono();
  app.onError(handleError);
  app.route("/", sub);

  test("ApiError は status と {message} で返る", async () => {
    const res = await app.request("/boom");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ message: "not found" });
  });

  test("未知のエラーは 500 になり詳細を漏らさない", async () => {
    const res = await app.request("/unknown");
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ message: "internal server error" });
  });
});
