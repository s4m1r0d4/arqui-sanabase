import cookieParser from "cookie-parser";
import express from "express";
import mongoose from "mongoose";

import { errorHandler } from "./middleware/error-handler.js";
import authRoutes from "./routes/auth.js";
import patientRoutes from "./routes/patients.js";
import userRoutes from "./routes/users.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", true);

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/health", (_request, response) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  response.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? "ok" : "degraded",
    database: databaseConnected ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/users", userRoutes);

app.use((_request, response) => {
  response.status(404).json({ error: "Ruta no encontrada" });
});

app.use(errorHandler);

export default app;
