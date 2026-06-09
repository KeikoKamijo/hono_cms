/* ───────── 監査値（app 側で管理） ───────── */
// db/schema.ts の auditColumns に入れる値を生成する。
// created は作成時のみ、updated は更新時のみセット。

/** *_by の暫定値（認証導入までのプレースホルダ） */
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