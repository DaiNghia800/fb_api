import { Kafka } from 'kafkajs';
import { config } from '../config';
import { checkAndSave } from '../db/idempotency';
import fbClient from '../facebook/client';
import { publishSendFailed } from '../kafka/producer';

const kafka = new Kafka({
  clientId: 'backend-api-consumer',
  brokers: [config.kafkaBroker],
});

export const consumer = kafka.consumer({ groupId: 'backend-api-group' });

export const startConsumer = async () => {
  await consumer.connect();
  console.log('[Kafka Consumer] Connected successfully');

  await consumer.subscribe({ topic: 'reply_commands', fromBeginning: false });
  await consumer.subscribe({ topic: 'send_retry', fromBeginning: false });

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

      const { command_id, post_id, comment_id, user_id, suggested_reply, reply_text, action, retry_count = 0 } = payload;
      const base_id = command_id || comment_id;
      const id = retry_count > 0 ? `${base_id}_retry_${retry_count}` : base_id;

      console.log(`[Kafka Consumer] Received message on topic ${topic}: id=${id}, action=${action}`);

      // 1. Check idempotency
      if (id) {
        try {
          const isNew = await checkAndSave(id);
          if (!isNew) {
            console.log(`[Kafka Consumer] Idempotency hit: id=${id} already processed. Skipping.`);
            return;
          }
        } catch (dbError) {
          console.error(`[Kafka Consumer] DB error during idempotency check for ${id}:`, dbError);
          // Depending on strictness, we might want to return here. For now, we continue or fail gracefully.
          return;
        }
      }

      // 2. Process message (call Facebook API)
      try {
        if (action === 'auto_reply') {
          const messageToSend = suggested_reply || reply_text;
          if (comment_id && messageToSend) {
            await fbClient.post(`/${comment_id}/comments`, { message: messageToSend });
            console.log(`[Kafka Consumer] Successfully processed auto_reply for comment_id=${comment_id}`);
          } else {
            console.warn(`[Kafka Consumer] Invalid data payload for auto_reply:`, payload);
          }
        } else if (action === 'escalate_to_human') {
          console.log(`[Kafka Consumer] Action escalate_to_human for comment_id=${comment_id}. Skipping auto reply.`);
        } else if (action === 'hide_comment') {
          if (comment_id) {
            await fbClient.post(`/${comment_id}`, { is_hidden: true });
            console.log(`[Kafka Consumer] Successfully processed hide_comment for comment_id=${comment_id}`);
          } else {
            console.warn(`[Kafka Consumer] Invalid data payload for hide_comment:`, payload);
          }
        } else if (action === 'blacklist_user') {
          if (user_id && post_id) {
            const page_id = post_id.split('_')[0];
            await fbClient.post(`/${page_id}/blocked`, { user: user_id });
            console.log(`[Kafka Consumer] Successfully processed blacklist_user for user_id=${user_id}`);
          } else {
            console.warn(`[Kafka Consumer] Invalid data payload for blacklist_user:`, payload);
          }
        } else {
          console.warn(`[Kafka Consumer] Unknown action: ${action}`);
        }
      } catch (error: any) {
        console.error(`[Kafka Consumer] Failed to process id=${id}:`, error.message);

        // 3. If failed, publish to send_failed
        await publishSendFailed({
          command_id: base_id,
          original_payload: payload,
          error_message: error.message,
          retry_count,
          failed_at: new Date().toISOString()
        });
      }
    },
  });
};
