import {createRoute, OpenAPIHono, z} from "@hono/zod-openapi";
import {swaggerUI} from "@hono/swagger-ui";
import { logger } from "hono/logger";
import {helloRoutes} from "./routes/hello.ts";
import { migrate } from "./db";
import {collectionRoutes} from "./routes/collections.ts";
import {itemRoutes} from "./routes/items.ts";

const app = new OpenAPIHono()
app.use(logger());

app.route("/", helloRoutes);
app.route("/", collectionRoutes)
app.route("/", itemRoutes)


app.doc("/doc", {
    openapi:"3.1.0",
    info: {version: "1.0.0", title: "bestjuku-cms PoC"},
})
app.get("/ui", swaggerUI({url: "/doc"}))

await migrate();
export default {port: 3000, fetch: app.fetch}