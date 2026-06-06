import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 3001,
  appSecret: process.env.APP_SECRET || '',
  verifyToken: process.env.VERIFY_TOKEN || '',
  kafkaBroker: process.env.KAFKA_BROKERS || process.env.KAFKA_BROKER || 'localhost:9092',
};
