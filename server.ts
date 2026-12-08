// Production server for self-hosting (e.g. Coolify): serves the built SPA from
// dist/ and runs the Vercel-style handlers from api/ under /api/*.
// Run with Node >= 22.18 (native TypeScript type stripping): `node server.ts`.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import projectsHandler from "./api/projects.ts";
import skillsHandler from "./api/skills.ts";

const PORT = Number(process.env.PORT) || 3000;
const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)), "dist");

// Minimal subset of VercelResponse that the handlers use.
type ApiResponse = ServerResponse & {
    status: (code: number) => ApiResponse;
    json: (body: unknown) => ApiResponse;
};
type Handler = (req: IncomingMessage, res: ApiResponse) => unknown;

const apiRoutes: Record<string, Handler> = {
    "/api/projects": projectsHandler as unknown as Handler,
    "/api/skills": skillsHandler as unknown as Handler,
};

const MIME: Record<string, string> = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".txt": "text/plain; charset=utf-8",
    ".pdf": "application/pdf",
};

function toApiResponse(res: ServerResponse): ApiResponse {
    const api = res as ApiResponse;
    api.status = (code) => {
        api.statusCode = code;
        return api;
    };
    api.json = (body) => {
        if (!api.headersSent) api.setHeader("Content-Type", "application/json; charset=utf-8");
        api.end(JSON.stringify(body));
        return api;
    };
    return api;
}

async function serveStatic(pathname: string, res: ServerResponse) {
    const filePath = normalize(join(ROOT, decodeURIComponent(pathname)));
    if (filePath !== ROOT && !filePath.startsWith(ROOT + sep)) {
        res.writeHead(403).end();
        return;
    }

    let target = filePath;
    const info = await stat(target).catch(() => null);
    if (!info || info.isDirectory()) {
        if (!info && extname(filePath)) {
            // Missing file (e.g. stale asset): don't answer with HTML.
            res.writeHead(404).end();
            return;
        }
        // SPA fallback
        target = join(ROOT, "index.html");
    }

    const isAsset = target.startsWith(join(ROOT, "assets") + sep);
    res.writeHead(200, {
        "Content-Type": MIME[extname(target).toLowerCase()] ?? "application/octet-stream",
        "Cache-Control": isAsset ? "public, max-age=31536000, immutable" : "no-cache",
    });
    createReadStream(target).pipe(res);
}

const server = createServer(async (req, res) => {
    try {
        const { pathname } = new URL(req.url ?? "/", "http://localhost");
        const route = apiRoutes[pathname.replace(/\/$/, "")];

        if (route) {
            await route(req, toApiResponse(res));
            return;
        }
        if (pathname.startsWith("/api/")) {
            res.writeHead(404, { "Content-Type": "application/json" }).end('{"error":"Not found"}');
            return;
        }
        if (req.method !== "GET" && req.method !== "HEAD") {
            res.writeHead(405).end();
            return;
        }
        await serveStatic(pathname, res);
    } catch (error) {
        console.error("Server error:", error);
        if (!res.headersSent) res.writeHead(500);
        res.end();
    }
});

server.listen(PORT, () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
});
