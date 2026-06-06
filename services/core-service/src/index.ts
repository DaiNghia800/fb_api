import express from 'express';
import { config } from './config';
import healthRouter from './routes/health';
import { connectProducer, disconnectProducer } from './kafka/producer';
import { startConsumer, stopConsumer } from './kafka/consumer';

const app = express();

app.use(express.json());

app.use('/health', healthRouter);

const startService = async () => {
  try {
    await connectProducer();
    await startConsumer();

    app.listen(config.port, () => {
      console.log(`[Core Service] Listening on port ${config.port}`);
    });
  } catch (error) {
    console.error('[Core Service] Failed to start:', error);
    process.exit(1);
  }
};

const gracefulShutdown = async () => {
  console.log('[Core Service] Shutting down...');
  try {
    await stopConsumer();
    await disconnectProducer();
    console.log('[Core Service] Cleanup complete. Exiting.');
    process.exit(0);
  } catch (error) {
    console.error('[Core Service] Error during shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

startService();
