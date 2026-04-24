import "./load-env.js";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runBytezChat } from "./bytez-api.js";
import { FTC_SYSTEM_PROMPT, extractText } from "./ftc-core.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = process.env.BYTEZ_MODEL?.trim() || "deepseek-ai/DeepSeek-V3";

function getApiKey() {
  const k = process.env.BYTEZ_API_KEY?.trim();
  if (!k) return null;
  return k;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () =>
      resolve(Buffer.concat(chunks).toString("utf8"))
    );
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const host = req.headers.host || `127.0.0.1:${PORT}`;
  const url = new URL(req.url || "/", `http://${host}`);

  if (req.method === "GET" && url.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (req.method === "GET" && url.pathname === "/") {
    const htmlPath = path.join(__dirname, "public", "index.html");
    if (!fs.existsSync(htmlPath)) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("Missing public/index.html");
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    });
    const stream = fs.createReadStream(htmlPath);
    stream.on("error", (err) => {
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "text/plain" });
      }
      res.end(String(err.message));
    });
    stream.pipe(res);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/chat") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    const apiKey = getApiKey();
    if (!apiKey) {
      res.writeHead(503);
      res.end(
        JSON.stringify({
          error:
            "BYTEZ_API_KEY is not set. Add it in Render → Environment (same name as in .env.example).",
        })
      );
      return;
    }
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || "{}");
      const { messages } = body;
      if (!Array.isArray(messages)) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: "Expected JSON body: { messages: [...] }" }));
        return;
      }
      const fullMessages = [
        { role: "system", content: FTC_SYSTEM_PROMPT },
        ...messages,
      ];
      const { error, output } = await runBytezChat({
        apiKey,
        modelId: MODEL_ID,
        messages: fullMessages,
        params: { temperature: 0.4 },
      });
      if (error) {
        res.writeHead(502);
        res.end(JSON.stringify({ error }));
        return;
      }
      const reply = extractText(output).trim() || "";
      res.writeHead(200);
      res.end(JSON.stringify({ reply }));
    } catch (e) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }));
    }
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`FTC chatbot (web): http://127.0.0.1:${PORT}`);
  console.log(`                   http://localhost:${PORT}`);
  if (!getApiKey()) {
    console.warn(
      "Warning: BYTEZ_API_KEY is unset — UI loads but /api/chat will return 503 until you set it."
    );
  }
});
