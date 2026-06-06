import { dbClient } from './client';

export const checkAndSave = async (commandId: string): Promise<boolean> => {
  try {
    const result = await dbClient.query(
      `INSERT INTO idempotency_keys (command_id) VALUES ($1) ON CONFLICT (command_id) DO NOTHING RETURNING command_id`,
      [commandId]
    );
    // If rowCount is 1, the insert was successful (key didn't exist)
    return result.rowCount === 1;
  } catch (error) {
    console.error(`Error in checkAndSave for commandId ${commandId}:`, error);
    throw error;
  }
};
