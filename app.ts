import { Hono } from "hono";
import { swaggerUI } from "@hono/swagger-ui";
import { openAPIRouteHandler } from "hono-openapi";
import { logger } from "hono/logger";
import { helloRoutes } from "./routes/hello.ts";
import { migrate } from "./db/migrate.ts";
import { collectionRoutes } from "./routes/collections.ts";
import { itemRoutes } from "./routes/items.ts";
import { handleError } from "./routes/errors.ts";

const app = new Hono();
app.use(logger());
app.onError(handleError);

app.route("/", helloRoutes);
app.route("/", collectionRoutes);
app.route("/", itemRoutes);

// OpenAPI スペック配信（hono-openapi がルート定義から生成）
app.get(
  "/doc",
  openAPIRouteHandler(app, {
    documentation: { openapi: "3.1.0", info: { version: "1.0.0", title: "bestjuku-cms PoC" } },
  }),
);
app.get("/ui", swaggerUI({ url: "/doc" }));

await migrate();
export default { port: 3000, fetch: app.fetch };