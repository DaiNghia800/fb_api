import express from 'express';
import { config } from './config';
import { connectProducer } from './kafka/producer';
import { startConsumer } from './kafka/consumer';

const app = express();
const port = config.port;

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'retry-service' });
});

const startService = async () => {
  try {
    await connectProducer();
    await startConsumer();

    app.listen(port, () => {
      console.log(`[Retry Service] Listening on port ${port}`);
    });
  } catch (error) {
    console.error('[Retry Service] Failed to start:', error);
    process.exit(1);
  }
};

startService();
