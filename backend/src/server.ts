import { env } from './config/env.js';
import { prisma } from './database/prisma.js';
import { createApp } from './http/app.js';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.info(`Football Simulator DZ API listening on http://localhost:${env.PORT}`);
});

function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
