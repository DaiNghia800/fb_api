import { Kafka } from 'kafkajs';
import { config } from '../config';
import { publishSendRetry } from './producer';
import { publishDeadLetter } from '../producers/deadLetterProducer';

const kafka = new Kafka({
  clientId: 'retry-service-consumer',
  brokers: [config.kafkaBroker],
});

export const consumer = kafka.consumer({ groupId: 'retry-service-group' });

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 5000;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const startConsumer = async () => {
  await consumer.connect();
  console.log('[Kafka Consumer] Connected successfully');

  await consumer.subscribe({ topic: 'send_failed', fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      if (!message.value) return;

      const payloadString = message.value.toString();
      let payload: any;
      try {
        payload = JSON.parse(payloadString);
      } catch (err) {
        console.error(`[Kafka Consumer] Failed to parse message: ${payloadString}`);
        return;
      }

      let { command_id, original_payload, error_message, retry_count = 0, failed_at } = payload;

      console.log(`[Kafka Consumer] Received failed message for command ${command_id}. Current retry count: ${retry_count}`);

      // 3.2.2 Phân biệt loại lỗi: Không retry với lỗi không thể khôi phục
      const isUnrecoverable = error_message?.includes('Invalid Token') || error_message?.includes('400');
      
      if (isUnrecoverable) {
        console.warn(`[Kafka Consumer] Unrecoverable error for command ${command_id}: ${error_message}. Skipping retry and moving to dead_letter.`);
        await publishDeadLetter({
          ...payload,
          final_failed_at: new Date().toISOString(),
          reason: 'Unrecoverable Error (e.g. Invalid Token 400)'
        });
        return;
      }

      if (retry_count >= MAX_RETRIES) {
        console.warn(`[Kafka Consumer] Max retries reached for command ${command_id}. Moving to dead_letter.`);
        await publishDeadLetter({
          ...payload,
          final_failed_at: new Date().toISOString(),
          reason: 'Max retries exceeded'
        });
        return;
      }

      // Exponential Backoff
      const waitTime = Math.pow(2, retry_count) * BASE_DELAY_MS;
      console.log(`[Kafka Consumer] Waiting for ${waitTime}ms before retrying command ${command_id}`);
      
      await delay(waitTime);

      // Increment retry_count and publish back to send_retry
      const retryPayload = {
        ...original_payload,
        retry_count: retry_count + 1
      };

      await publishSendRetry(retryPayload);
    },
  });
};
