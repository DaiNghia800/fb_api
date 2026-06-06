interface SpamResult {
  isSpam: boolean;
  spamType: 'link' | 'repeat' | 'phone' | 'blacklist' | null;
  confidence: number;
}

// Track message history per user for 'repeat' detection
// Structure: Map<userId, { content: string, count: number, resetTime: number }>
const messageHistory = new Map<string, { content: string; count: number; resetTime: number }>();
// Track overall spam violations per user
const spamViolations = new Map<string, { count: number; resetTime: number }>();
const HISTORY_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours

export const detectSpam = (userId: string, content: string): SpamResult => {
  const text = content.toLowerCase();
  const now = Date.now();

  let isSpamFound = false;
  let detectedType: 'link' | 'phone' | 'repeat' | null = null;
  let confidence = 0;

  // 1. Check for links
  const urlRegex = /(http|https|bit\.ly|t\.co|goo\.gl|tinyurl)\S+/i;
  if (urlRegex.test(text)) {
    isSpamFound = true;
    detectedType = 'link';
    confidence = 1.0;
  }

  // 2. Check for phone numbers (>= 9 digits with optional spaces/dashes)
  if (!isSpamFound) {
    const phoneRegex = /(\d[\s-]?){9,}/;
    if (phoneRegex.test(text)) {
      isSpamFound = true;
      detectedType = 'phone';
      confidence = 0.8;
    }
  }

  // 3. Check for repeating messages (3+ times in 24h)
  if (!isSpamFound) {
    const history = messageHistory.get(userId);
    if (!history || now > history.resetTime) {
      messageHistory.set(userId, { content: text, count: 1, resetTime: now + HISTORY_WINDOW_MS });
    } else {
      if (history.content === text) {
        history.count++;
        if (history.count >= 3) {
          isSpamFound = true;
          detectedType = 'repeat';
          confidence = 0.9;
        }
      } else {
        // Overwrite with new message content
        messageHistory.set(userId, { content: text, count: 1, resetTime: now + HISTORY_WINDOW_MS });
      }
    }
  }

  // 4. Update Spam Violations Counter
  if (isSpamFound) {
    let violations = spamViolations.get(userId);
    if (!violations || now > violations.resetTime) {
      violations = { count: 0, resetTime: now + HISTORY_WINDOW_MS };
    }
    violations.count++;
    spamViolations.set(userId, violations);

    if (violations.count >= 3) {
      return { isSpam: true, spamType: 'blacklist', confidence: 1.0 };
    }
    
    return { isSpam: true, spamType: detectedType, confidence: confidence };
  }

  return { isSpam: false, spamType: null, confidence: 0 };
};
