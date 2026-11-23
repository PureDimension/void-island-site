import { createServer } from "node:http";
import next from "next";

const port = Number(process.env.PORT || 3100);
const pending = process.argv.includes("--pending-api");
const app = next({ dev: false });
await app.prepare();
const handle = app.getRequestHandler();

createServer((request, response) => {
  const pathname = new URL(request.url, "http://localhost").pathname;
  if (pathname === "/api" || pathname.startsWith("/api/") || pathname.startsWith("/socket.io/")) {
    // Preview only: no request reaches a backend handler.
    if (pending) return;
    response.writeHead(503, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: { code: "BACKEND_UNAVAILABLE", message: "前端预览未连接后端。" } }));
    return;
  }
  handle(request, response);
}).listen(port, "127.0.0.1", () => {
  console.log(`Frontend preview: http://localhost:${port}`);
  console.log(pending ? "API responses are intentionally held pending to preview loading." : "Backend is disconnected; API requests return 503.");
});
