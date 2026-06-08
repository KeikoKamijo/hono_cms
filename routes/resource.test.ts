import { test, expect, describe } from "bun:test";
import { IdParam, PLACEHOLDER_USER, auditCreate, auditTouch } from "./resource";

const isIso = (s: string) => new Date(s).toISOString() === s;

describe("IdParam", () => {
  // 我々の設計判断: path/クエリの文字列 id を number に coerce する
  test("文字列の id を number に coerce する", () => {
    expect(IdParam.parse({ id: "5" })).toEqual({ id: 5 });
  });
});

describe("auditCreate", () => {
  // 契約: created だけをセット（updated は null のまま）・placeholder・ISO
  test("createdAt(ISO)/createdBy のみを返す", () => {
    const a = auditCreate();
    expect(Object.keys(a).sort()).toEqual(["createdAt", "createdBy"]);
    expect(a.createdBy).toBe(PLACEHOLDER_USER);
    expect(isIso(a.createdAt)).toBe(true);
  });
});

describe("auditTouch", () => {
  // 契約: updated 側だけをセット・placeholder・ISO
  test("updatedAt(ISO)/updatedBy のみを返す", () => {
    const t = auditTouch();
    expect(Object.keys(t).sort()).toEqual(["updatedAt", "updatedBy"]);
    expect(t.updatedBy).toBe(PLACEHOLDER_USER);
    expect(isIso(t.updatedAt)).toBe(true);
  });
});
