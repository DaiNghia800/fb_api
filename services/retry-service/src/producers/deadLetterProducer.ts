import { producer } from '../kafka/producer';

/**
 * Đẩy tin nhắn vào Dead Letter Queue khi số lần thử lại vượt quá giới hạn
 * hoặc gặp các lỗi không thể khôi phục (như Invalid Token 400).
 */
export const publishDeadLetter = async (payload: any) => {
  try {
    await producer.send({
      topic: 'dead_letter',
      messages: [
        {
          key: payload.command_id || 'default-key',
          value: JSON.stringify(payload),
        },
      ],
    });
    console.log(`[Kafka Producer] Đã đẩy tin nhắn lỗi vào DLQ (dead_letter) cho command ${payload.command_id}. Lý do: ${payload.reason || 'Unknown'}`);
  } catch (error) {
    console.error(`[Kafka Producer Error] Lỗi khi đẩy tin nhắn vào DLQ:`, error);
  }
};
