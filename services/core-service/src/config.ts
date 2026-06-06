import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3002', 10),
  kafkaBroker: process.env.KAFKA_BROKERS || process.env.KAFKA_BROKER || 'localhost:9092',
  aiProvider: process.env.AI_PROVIDER || 'openai', // 'anthropic', 'openai', or 'gemini'
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};
