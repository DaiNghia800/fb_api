import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  pageAccessToken: process.env.PAGE_ACCESS_TOKEN || '',
  pageId: process.env.PAGE_ID || '',
  kafkaBroker: process.env.KAFKA_BROKER || process.env.KAFKA_BROKERS || 'localhost:9092',
  databaseUrl: process.env.DATABASE_URL || process.env.DB_URL || 'postgresql://fb_api_user:fb_api_password@localhost:5432/fb_api_db',
  jwtSecret: process.env.JWT_SECRET || 'secret',
};
