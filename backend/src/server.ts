import { createServer } from 'node:http';

import { env } from './config/env.js';
import { prisma } from './database/prisma.js';
import { createApp } from './http/app.js';
import { attachNewsRealtime, emitFixturesUpdated } from './realtime/news-realtime.js';
import { attachFriendsRealtime } from './realtime/friends-realtime.js';
import { simulateScheduledDay } from './modules/seasons/season-admin.service.js';

const app = createApp();
const httpServer = createServer(app);
const MATCH_TICK_INTERVAL_MS = 30_000;
let isMatchTickRunning = false;

attachNewsRealtime(httpServer);
attachFriendsRealtime(httpServer);

async function runScheduledMatchTick() {
  if (isMatchTickRunning) {
    return;
  }

  isMatchTickRunning = true;
  try {
    const result = await simulateScheduledDay(prisma);
    for (const divisionId of result.playedDivisionIds) {
      emitFixturesUpdated({ divisionId });
    }
  } catch (error) {
    console.warn('Unable to process scheduled match tick.', error);
  } finally {
    isMatchTickRunning = false;
  }
}

const matchTick = setInterval(runScheduledMatchTick, MATCH_TICK_INTERVAL_MS);
void runScheduledMatchTick();

const server = httpServer.listen(env.PORT, () => {
  console.info(`Football Simulator DZ API listening on http://localhost:${env.PORT}`);
});

function shutdown() {
  clearInterval(matchTick);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
