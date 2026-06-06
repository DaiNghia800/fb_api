import { AIAnalysisResult } from '../ai/analyze';
import { randomUUID } from 'crypto';

interface SpamResult {
  isSpam: boolean;
  spamType: 'link' | 'repeat' | 'phone' | 'blacklist' | null;
  confidence: number;
}

export interface ReplyCommand {
  command_id: string;
  action: 'hide_comment' | 'auto_reply' | 'pending_review' | 'blacklist_user';
  comment_id: string;
  post_id: string;
  user_id?: string;
  reply_text?: string;
  reason: string;
  flag?: string;
}

export const evaluateRule = (
  normalizedEvent: any, 
  spamResult: SpamResult, 
  aiResult: AIAnalysisResult,
  isRateLimited: boolean,
  userId: string
): ReplyCommand => {
  const command: ReplyCommand = {
    command_id: randomUUID(),
    action: 'pending_review',
    comment_id: normalizedEvent.comment_id || normalizedEvent.message_id || '',
    post_id: normalizedEvent.post_id || '',
    user_id: userId,
    reason: 'default'
  };

  if (isRateLimited) {
    command.action = 'pending_review';
    command.reason = 'rate_limited';
    return command;
  }

  if (spamResult.isSpam) {
    if (spamResult.spamType === 'blacklist') {
      command.action = 'blacklist_user';
      command.reason = 'spam_limit_exceeded';
    } else if (spamResult.spamType === 'link' || spamResult.spamType === 'phone') {
      command.action = 'hide_comment';
      command.reason = `spam_${spamResult.spamType}`;
    } else if (spamResult.spamType === 'repeat') {
      command.action = 'hide_comment';
      command.reason = 'spam_repeat';
      command.flag = 'blacklist_internal';
    }
    return command;
  }

  const { intent, sentiment, suggested_reply } = aiResult;

  if (sentiment === 'negative' && intent === 'complaint') {
    command.action = 'auto_reply';
    command.reply_text = suggested_reply;
    command.reason = 'negative_complaint';
  } else if (sentiment === 'positive' && intent === 'positive_feedback') {
    command.action = 'auto_reply';
    command.reply_text = suggested_reply;
    command.reason = 'positive_feedback';
  } else if (intent === 'ask_price') {
    command.action = 'auto_reply';
    command.reply_text = suggested_reply;
    command.reason = 'ask_price';
  } else {
    command.action = 'pending_review';
    command.reason = `unhandled_intent_${intent}`;
  }

  return command;
};
