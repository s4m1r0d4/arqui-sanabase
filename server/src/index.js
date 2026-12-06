import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { env } from "./config/env.js";

async function start() {
  await connectDatabase(env.mongoUri);

  const server = app.listen(env.port, () => {
    console.log(`API escuchando en http://localhost:${env.port}`);
  });

  async function shutdown(signal) {
    console.log(`Recibida señal ${signal}, cerrando servidor...`);

    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
}

start().catch((error) => {
  console.error("No se pudo iniciar la API", error);
  process.exit(1);
});
