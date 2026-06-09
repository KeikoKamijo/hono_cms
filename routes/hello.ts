import { describeRoute, validator } from "hono-openapi";
import { z } from "zod";
import { createRouter } from "./core";
import { jsonResponse } from "./openapi";

const HelloRequest = z.object({ name: z.string() });
const HelloResponse = z.object({ message: z.string() });

export const helloRoutes = createRouter();

helloRoutes.get(
  "/hello",
  describeRoute({ description: "hello world", responses: { 200: jsonResponse(HelloResponse, "hello world") } }),
  (c) => c.json({ message: "hello world" }, 200),
);

helloRoutes.post(
  "/hello",
  describeRoute({
    description: "name を受け取って挨拶を返す",
    responses: { 200: jsonResponse(HelloResponse, "挨拶") },
  }),
  validator("json", HelloRequest),
  (c) => {
    const { name } = c.req.valid("json");
    return c.json({ message: `hello ${name}!` }, 200);
  },
);
