import { z } from "zod";
import { describeRoute, resolver } from "hono-openapi";
import { NotFoundBody } from "../schemas/common";

/**
 * OpenAPI ドキュメント生成ヘルパー（hono-openapi 用）。
 *
 * - describeRoute({ responses }) … レスポンスの doc 化（resolver でスキーマを載せる）
 * - これらは **ドキュメント専用** で、validator / handler の型推論には影響しない
 * - 返り値の型を縛るのは routes/core.ts の reply 側で行う
 */

/* ───────── example ───────── */

/**
 * スキーマに OpenAPI example を型安全に付与する（value は z.infer<S> に一致必須）。
 * zod の .meta に載るので、validator（リクエストボディ）・resolver（レスポンス）の両方に出る。
 * validator("json", example(Schema, {...})) のようにインラインで使うと FastAPI の Body(...) 風。
 */
export const example = <S extends z.ZodType>(schema: S, value: z.infer<S>): S =>
  schema.meta({ example: value }) as S;

/* ───────── レスポンスヘルパー ───────── */

/**
 * describeRoute の responses に入れる JSON レスポンス1件。
 * schema は resolver でラップして OpenAPI スキーマ化する。
 * example はスキーマの型に一致必須（z.infer<S>）なのでズレない。
 */
export const jsonResponse = <S extends z.ZodType>(schema: S, description: string, example?: z.infer<S>) => ({
  description,
  content: {
    "application/json": { schema: resolver(schema), ...(example !== undefined ? { example } : {}) },
  },
});

/** 共通 404 レスポンス */
export const notFoundResponse = () => jsonResponse(NotFoundBody, "Not Found");

/* ───────── メソッド別 describeRoute プリセット ───────── */
// CRUD の定石（成功ステータス・404 の有無）をデフォルト化する。

interface DocOptions<S extends z.ZodType> {
  /** オペレーションの説明 */
  description?: string;
  /** 成功レスポンスの example */
  example?: z.infer<S>;
  /** 概要 */
  summary?: string;
  /** タグ */
  tags?: string[];
}

const operationDoc = <S extends z.ZodType>(
  schema: S,
  successStatus: number,
  successText: string,
  withNotFound: boolean,
  opts?: DocOptions<S>,
) =>
  describeRoute({
    description: opts?.description,
    summary: opts?.summary,
    tags: opts?.tags,
    responses: {
      [successStatus]: jsonResponse(schema, successText, opts?.example),
      ...(withNotFound ? { 404: notFoundResponse() } : {}),
    },
  });

/** POST: 201 Created（404 なし） */
export const createDoc = <S extends z.ZodType>(schema: S, opts?: DocOptions<S>) =>
  operationDoc(schema, 201, "Created", false, opts);

/** GET 一覧 / upsert など: 200 OK（404 なし） */
export const listDoc = <S extends z.ZodType>(schema: S, opts?: DocOptions<S>) =>
  operationDoc(schema, 200, "OK", false, opts);

/** GET 単体: 200 OK + 404 */
export const getDoc = <S extends z.ZodType>(schema: S, opts?: DocOptions<S>) =>
  operationDoc(schema, 200, "OK", true, opts);

/** PATCH / PUT: 200 OK + 404 */
export const updateDoc = <S extends z.ZodType>(schema: S, opts?: DocOptions<S>) =>
  operationDoc(schema, 200, "OK", true, opts);

/** DELETE: 204 No Content + 404（リクエストボディも成功ボディも持たない） */
export const deleteDoc = (opts?: { description?: string; summary?: string; tags?: string[] }) =>
  describeRoute({
    description: opts?.description,
    summary: opts?.summary,
    tags: opts?.tags,
    responses: {
      204: { description: "No Content" },
      404: notFoundResponse(),
    },
  });