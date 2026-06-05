import {createRoute, OpenAPIHono, z} from "@hono/zod-openapi";

const HelloRequest = z
  .object({ name: z.string() })
  .openapi("HelloRequest");


const HelloResponse = z
    .object({message: z.string()})
    .openapi("HelloResponse");


export const helloRoutes = new OpenAPIHono();

const getHelloRoute = createRoute({
  method: "get",
  path: "/hello",
  responses: {
    200: {
      content: { "application/json": { schema: HelloResponse } },
      description: "hello world",
    },
  },
});


helloRoutes.openapi(getHelloRoute, (c) => {
    return c.json({message: "hello world"}, 200)
})



const postHelloRoute = createRoute({
    method: "post",
    path: "/hello",
    request: {
        body: {
            content: {"application/json": {schema: HelloRequest}},
        },
    },
    responses:{
    200: {
      content: { "application/json": { schema: HelloResponse } },
      description: "name を受け取って挨拶を返す",
    },
  },
})

helloRoutes.openapi(postHelloRoute, (c) => {
  const { name } = c.req.valid("json");
  return c.json({ message: `hello ${name}!` }, 200);
});
