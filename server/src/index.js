import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { createDb, DEFAULT_DB_PATH } from "./db.js";
import express from "express";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3001;
const dbPath = process.env.DATABASE_PATH || DEFAULT_DB_PATH;

const db = createDb(dbPath);
const app = createApp(db);

const clientDist = path.join(__dirname, "..", "..", "client", "dist");
// Serve the built UI on `npm start` (no --watch). `npm run dev` is API-only; Vite hosts the UI.
const serveClient = process.env.npm_lifecycle_event !== "dev" && fs.existsSync(clientDist);
if (serveClient) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.listen(PORT, () => {
  const mode = serveClient ? "API + UI" : "API";
  console.log(`Student Marks ${mode} listening on http://localhost:${PORT}`);
});
