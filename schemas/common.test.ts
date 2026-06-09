import { test, expect, describe } from "bun:test";
import { IdParam } from "./common";

describe("IdParam", () => {
  // 我々の設計判断: path/クエリの文字列 id を number に coerce する
  test("文字列の id を number に coerce する", () => {
    expect(IdParam.parse({ id: "5" })).toEqual({ id: 5 });
  });
});
