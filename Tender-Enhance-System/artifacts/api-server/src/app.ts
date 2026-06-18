import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import router from "./routes";
import { logger } from "./lib/logger";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

// Serve frontend static files in production (only if build exists)
const frontendDir = path.resolve(__dirname, "../../tender-eval/dist/public");
if (fs.existsSync(frontendDir)) {
  app.use(express.static(frontendDir));
  // SPA fallback: Express 5 named wildcard syntax
  app.get("/{*path}", (_req, res) => {
    res.sendFile(path.join(frontendDir, "index.html"));
  });
  logger.info({ frontendDir }, "Serving frontend static files");
} else {
  logger.warn({ frontendDir }, "Frontend build not found, API-only mode");
}

export default app;
