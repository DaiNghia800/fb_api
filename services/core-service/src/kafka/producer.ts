import { Kafka, Producer } from 'kafkajs';
import { config } from '../config';

const kafka = new Kafka({
  clientId: 'core-service',
  brokers: [config.kafkaBroker]
});

const producer: Producer = kafka.producer();

export const connectProducer = async () => {
  await producer.connect();
  console.log('[Kafka] Producer connected');
};

export const disconnectProducer = async () => {
  await producer.disconnect();
};

export const publishReplyCommand = async (command: any) => {
  try {
    await producer.send({
      topic: 'reply_commands',
      messages: [
        { value: JSON.stringify(command) }
      ]
    });
    console.log(`[Kafka] Published reply command for event: ${command.comment_id || command.post_id}`);
  } catch (error) {
    console.error('[Kafka] Error publishing reply command:', error);
  }
};
