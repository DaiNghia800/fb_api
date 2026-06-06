import { Kafka, Consumer } from 'kafkajs';
import { config } from '../config';
import { checkIdempotency } from '../utils/idempotency';
import { checkRateLimit } from '../rateLimit/tracker';
import { detectSpam } from '../spam/detector';
import { analyzeContent } from '../ai/analyze';
import { evaluateRule } from '../automation/ruleEngine';
import { publishReplyCommand } from './producer';

const kafka = new Kafka({
  clientId: 'core-service',
  brokers: [config.kafkaBroker]
});

const consumer: Consumer = kafka.consumer({ groupId: 'core-service-group' });

// Removed old duplicate map logic in favor of utils/idempotency.ts

export const startConsumer = async () => {
  await consumer.connect();
  console.log('[Kafka] Consumer connected');
  
  await consumer.subscribe({ topic: 'raw_events', fromBeginning: false });
  
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      if (!message.value) return;

      try {
        const eventData = JSON.parse(message.value.toString());
        const eventId = eventData.event_id;
        
        if (!eventId) {
          console.warn('[Kafka] Received event without event_id, skipping');
          return;
        }

        if (checkIdempotency(eventId)) {
          console.log(`[Kafka] Duplicate event ignored: ${eventId}`);
          return;
        }

        const userId = eventData.sender_id || eventData.user_id || 'unknown';
        const content = eventData.content || eventData.message || '';

        // 1. Rate Limit Check
        const isRateLimited = checkRateLimit(userId);
        
        if (isRateLimited) {
          console.warn(`\x1b[33m[Rate Limit Warning] User ${userId} exceeded 20 comments/min. AI analysis and DB operations are suspended.\x1b[0m`);
        }
        
        // 2. Spam Detection
        const spamResult = detectSpam(userId, content);

        let aiResult = {
          intent: 'unknown',
          sentiment: 'neutral',
          confidence: 0,
          suggested_reply: ''
        };

        // 3. AI Analysis (skip if rate limited or spam)
        if (!isRateLimited && !spamResult.isSpam && content) {
          aiResult = await analyzeContent(content);
        }

        // 4. Rule Engine
        const replyCommand = evaluateRule(eventData, spamResult, aiResult, isRateLimited, userId);

        // 5. Publish Command
        await publishReplyCommand(replyCommand);

      } catch (error) {
        console.error('[Kafka] Error processing message:', error);
      }
    }
  });
};

export const stopConsumer = async () => {
  await consumer.disconnect();
};
