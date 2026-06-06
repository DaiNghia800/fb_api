import express from 'express';
import { config } from './config';
import healthRouter from './routes/health';
import webhookRouter from './routes/webhook';
import { connectKafka, disconnectKafka } from './kafka/producer';

const app = express();

app.use(healthRouter);
app.use(webhookRouter);

async function startServer() {
  await connectKafka();

  const server = app.listen(config.port, () => {
    console.log(`Webhook service listening at http://localhost:${config.port}`);
  });

  const shutdown = async () => {
    console.log('Shutting down...');
    server.close(() => {
      console.log('HTTP server closed');
    });
    await disconnectKafka();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch(console.error);
