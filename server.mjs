import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { networkInterfaces } from "node:os";
const root = path.resolve("dist");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".json": "application/json",
};
const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    const file = path.resolve(
      root,
      "." + (pathname === "/" ? "/index.html" : pathname),
    );
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403);
      res.end();
      return;
    }
    if (!(await stat(file)).isFile()) throw new Error("not found");
    res.writeHead(200, {
      "Content-Type": mime[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404);
    res.end("Arquivo não encontrado.");
  }
});
server.listen(Number(process.env.PORT || 4173), "0.0.0.0", () => {
  console.log("Recorta Festa: http://localhost:" + server.address().port);
  for (const entries of Object.values(networkInterfaces()))
    for (const item of entries || [])
      if (item.family === "IPv4" && !item.internal)
        console.log(
          "No celular, na mesma rede: http://" +
            item.address +
            ":" +
            server.address().port,
        );
});
