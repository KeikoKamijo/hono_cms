import { test, expect, describe } from "bun:test";
import { z } from "zod";
import { jsonResponse } from "./openapi";

describe("jsonResponse", () => {
  const S = z.object({ ok: z.boolean() });

  test("description と content（resolver でラップした schema）を返す", () => {
    const r = jsonResponse(S, "OK");
    expect(r.description).toBe("OK");
    // resolver はオブジェクト（toOpenAPISchema 等を持つ）
    expect(typeof r.content["application/json"].schema.toOpenAPISchema).toBe("function");
    expect("example" in r.content["application/json"]).toBe(false);
  });

  test("example を渡すと MediaType に example が載る", () => {
    const r = jsonResponse(S, "OK", { ok: true });
    expect((r.content["application/json"] as { example?: unknown }).example).toEqual({ ok: true });
  });
});
