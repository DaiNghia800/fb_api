import { Kafka } from 'kafkajs';
import { config } from '../config';

const kafka = new Kafka({
  clientId: 'backend-api',
  brokers: [config.kafkaBroker],
});

export const producer = kafka.producer();

export const publishSendFailed = async (payload: {
  command_id: string;
  original_payload: any;
  error_message: string;
  retry_count: number;
  failed_at: string;
}) => {
  try {
    await producer.send({
      topic: 'send_failed',
      messages: [
        {
          key: payload.command_id,
          value: JSON.stringify(payload),
        },
      ],
    });
    console.log(`[Kafka Producer] Published to send_failed for command ${payload.command_id}`);
  } catch (error) {
    console.error(`[Kafka Producer Error] Failed to publish send_failed:`, error);
  }
};

export const connectProducer = async () => {
  await producer.connect();
  console.log('[Kafka Producer] Connected successfully');
};
