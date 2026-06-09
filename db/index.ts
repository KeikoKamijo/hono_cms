import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

// 接続のみを担う。テーブル定義は ./schema、マイグレーションは ./migrate。
const DATABASE_URL = "postgres://poc:poc@127.0.0.1:5432/pocdb";

const client = postgres(DATABASE_URL);
export const db = drizzle(client);
