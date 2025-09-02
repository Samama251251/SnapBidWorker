import { Hono } from "hono";
import { DurableObject } from "cloudflare:workers";

export class WebSocketHibernationServer extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  async sayHello(name: string): Promise<string> {
    return `Hello, ${name}!`;
  }

  // Optionally, you can also expose a fetch() method if you want the DO
  // itself to respond directly to requests.
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/hello") {
      return new Response(await this.sayHello("Durable Object"), {
        headers: { "Content-Type": "text/plain" },
      });
    }

    return new Response("Not found", { status: 404 });
  }
}

const app = new Hono<{ Bindings: Env }>();

// Regular Worker route
app.get("/", (c) => {
  return c.text("Hello from Hono Worker!");
});

// Route that calls the DO via stub
app.get("/do/:name", async (c) => {
  const name = c.req.param("name");

  // get DO stub (each DO identified by name or id)
  const id = c.env.MY_DURABLE_OBJECT.idFromName("foo"); // you can use dynamic names too
  const stub = c.env.MY_DURABLE_OBJECT.get(id);


  const greeting = await stub.sayHello(name); // uses the class method directly
  return c.text(greeting);


});

export default app;
