import { createServer } from 'node:http';

import { env } from './config/env.js';
import { prisma } from './database/prisma.js';
import { createApp } from './http/app.js';
import { attachNewsRealtime } from './realtime/news-realtime.js';

const app = createApp();
const httpServer = createServer(app);

attachNewsRealtime(httpServer);

const server = httpServer.listen(env.PORT, () => {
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
