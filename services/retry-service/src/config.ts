import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 3003,
  kafkaBroker: process.env.KAFKA_BROKER || process.env.KAFKA_BROKERS || 'localhost:9092',
};
