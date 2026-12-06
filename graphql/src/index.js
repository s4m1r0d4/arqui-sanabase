import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { env } from "./config/env.js";

async function start() {
  await connectDatabase(env.mongoUri);

  const { app, apolloServer } = await createApp();

  const server = app.listen(env.port, () => {
    console.log(`API GraphQL escuchando en http://localhost:${env.port}/graphql`);
  });

  async function shutdown(signal) {
    console.log(`Recibida señal ${signal}, cerrando servidor GraphQL...`);

    server.close(async () => {
      await apolloServer.stop();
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
  console.error("No se pudo iniciar la API GraphQL", error);
  process.exit(1);
});
