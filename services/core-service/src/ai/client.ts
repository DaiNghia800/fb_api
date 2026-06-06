import { config } from '../config';
import { SYSTEM_PROMPT, getUserPrompt } from './prompts';
import { aiCircuitBreaker } from '../utils/circuitBreaker';

const TIMEOUT_MS = 10000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

interface AIResponse {
  content: string;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const fetchWithTimeout = async (url: string, options: RequestInit, timeout: number): Promise<Response> => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    return response;
  } finally {
    clearTimeout(id);
  }
};

const callOpenAI = async (content: string): Promise<string> => {
  const url = 'https://api.openai.com/v1/chat/completions';
  const payload = {
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: getUserPrompt(content) }
    ],
    temperature: 0.3,
  };

  const response = await fetchWithTimeout(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.openaiApiKey}`
    },
    body: JSON.stringify(payload)
  }, TIMEOUT_MS);

  if (!response.ok) {
    throw new Error(`OpenAI API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
};

const callAnthropic = async (content: string): Promise<string> => {
  const url = 'https://api.anthropic.com/v1/messages';
  const payload = {
    model: 'claude-3-5-sonnet-20240620',
    system: SYSTEM_PROMPT,
    messages: [
      { role: 'user', content: getUserPrompt(content) }
    ],
    max_tokens: 300,
    temperature: 0.3,
  };

  const response = await fetchWithTimeout(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.anthropicApiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify(payload)
  }, TIMEOUT_MS);

  if (!response.ok) {
    throw new Error(`Anthropic API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.content[0].text;
};

const callGemini = async (content: string): Promise<string> => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${config.geminiApiKey}`;
  const payload = {
    system_instruction: {
      parts: { text: SYSTEM_PROMPT }
    },
    contents: [{
      parts: [{ text: getUserPrompt(content) }]
    }],
    generationConfig: {
      temperature: 0.3,
    }
  };

  const response = await fetchWithTimeout(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload)
  }, TIMEOUT_MS);

  if (!response.ok) {
    throw new Error(`Gemini API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
};

const executeAIProvider = async (content: string): Promise<string> => {
  if (config.aiProvider === 'openai') {
    return await callOpenAI(content);
  } else if (config.aiProvider === 'gemini') {
    return await callGemini(content);
  } else {
    return await callAnthropic(content);
  }
};

const executeAIWithRetry = async (content: string, attempt = 1): Promise<string> => {
  try {
    return await executeAIProvider(content);
  } catch (error: any) {
    const isTimeout = error.name === 'AbortError' || error.message.includes('timeout');
    const is5xx = error.message.includes('500') || error.message.includes('502') || error.message.includes('503') || error.message.includes('504');
    
    if (attempt <= MAX_RETRIES && (isTimeout || is5xx)) {
      console.warn(`[AI Client] Attempt ${attempt} failed, retrying in ${RETRY_DELAY_MS}ms...`, error.message);
      await sleep(RETRY_DELAY_MS);
      return executeAIWithRetry(content, attempt + 1);
    }
    
    throw error;
  }
};

export const callAIWithRetry = async (content: string): Promise<string> => {
  // Bọc cuộc gọi AI (đã bao gồm retry cơ bản) vào trong Circuit Breaker
  const action = () => executeAIWithRetry(content, 1);
  
  // Trả về một JSON string mô phỏng AI response khi Circuit Breaker vào trạng thái OPEN hoặc gọi lỗi
  const fallback = async () => JSON.stringify({
    intent: 'other',
    sentiment: 'neutral',
    confidence: 0,
    suggested_reply: 'Hệ thống AI đang quá tải, mạch bảo vệ (Circuit Breaker) đã được kích hoạt. Vui lòng thử lại sau.'
  });

  return aiCircuitBreaker.fire(action, fallback);
};
