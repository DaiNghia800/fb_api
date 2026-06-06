import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import { config } from './config';
import { initDb } from './db/client';
import { connectProducer } from './kafka/producer';
import { startConsumer } from './consumers/replyCommandsConsumer';
import { errorHandler } from './middleware/errorHandler';

import healthRoutes from './routes/health';
import postsRoutes from './routes/posts';
import commentsRoutes from './routes/comments';

const app = express();

app.use(express.json());

// Routes
app.use('/health', healthRoutes);
app.use('/posts', postsRoutes);
// Using nested router for comments
app.use('/posts/:postId/comments', commentsRoutes);

// Global Error Handler
app.use(errorHandler);

const startServer = async () => {
  try {
    // 1. Init Database
    await initDb();

    // 2. Init Kafka
    await connectProducer();
    // Start consumer in background
    startConsumer().catch((err) => {
      console.error('Failed to start Kafka consumer:', err);
    });

    // 3. Start Express
    app.listen(config.port, () => {
      console.log(`Backend API listening on port ${config.port}`);
    });
  } catch (error) {
    console.error('Failed to start application:', error);
    process.exit(1);
  }
};

startServer();
