import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";
import type { DefaultEventsMap } from "socket.io";
import express from "express";
import { loadGames } from "./project/aether/gameRegistry";
import { attachAether, type AetherSocketData } from "./project/aether/socket";
import { initLepidEyeDatabase } from "./project/lepid-eye/migrations";

const games = loadGames(process.env.AETHER_GAME_LIST);

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = express();
  const httpServer = createServer(server);
  const io = new Server<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, AetherSocketData>(httpServer);

  initLepidEyeDatabase();

  const aether = attachAether(io, { games });

  // Keep logout and Socket presence in the same server instance.
  server.delete("/api/v1/auth/aether/session", async (req, res) => {
    const response = await aether.logout(new Request("http://localhost/api/v1/auth/aether/session", {
      method: "DELETE", headers: req.headers as Record<string, string>,
    }));
    for (const [name, value] of response.headers) {
      if (name !== "set-cookie") res.set(name, value);
    }
    const cookies = response.headers.getSetCookie();
    if (cookies.length) res.set("Set-Cookie", cookies);
    res.status(response.status).send(await response.text());
  });

  // 1. 静态资源优先级处理 (无需通配符字符串)
  server.use((req, res, next) => {
    const parsedUrl = parse(req.url, true);
    const pathname = parsedUrl.pathname!;

    // 显式允许 Next.js 内部资源
    if (pathname.startsWith('/_next') || pathname.startsWith('/static')) {
      return handle(req, res, parsedUrl);
    }
    next();
  });

  // 2. 静态文件目录
  server.use(express.static('public'));

  // 3. 核心修复：路由全接管
  // 不再使用 '*' 字符串，而是使用 .use() 不带路径参数，
  // 这样它会捕获所有到达这里的请求。
  server.use((req, res) => {
    // 排除 API

    const parsedUrl = parse(req.url, true);
    return handle(req, res, parsedUrl);
  });

  const PORT = (process.env.PORT || 3000) as number;
  httpServer.listen(PORT, (error?: Error) => {
    if (error) throw error;
    console.log(`---`);
    console.log(`> [Aether Core] Mode: ${dev ? "DEVELOPMENT" : "PRODUCTION"}`);
    console.log(`> [Aether Core] URL: http://localhost:${PORT}`);
    console.log(`---`);
  });
});
