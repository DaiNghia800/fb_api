import { callAIWithRetry } from './client';

export interface AIAnalysisResult {
  intent: string;
  sentiment: string;
  confidence: number;
  suggested_reply: string;
}

const FALLBACK_RESULT: AIAnalysisResult = {
  intent: 'unknown',
  sentiment: 'neutral',
  confidence: 0,
  suggested_reply: ''
};

export const analyzeContent = async (content: string): Promise<AIAnalysisResult> => {
  const startTime = Date.now();
  
  try {
    const rawResult = await callAIWithRetry(content);
    
    // Attempt to extract JSON from the response (in case AI wraps it in markdown blocks)
    let jsonString = rawResult.trim();
    if (jsonString.startsWith('\`\`\`json')) {
      jsonString = jsonString.replace(/\`\`\`json/, '').replace(/\`\`\`$/, '').trim();
    } else if (jsonString.startsWith('\`\`\`')) {
      jsonString = jsonString.replace(/\`\`\`/, '').replace(/\`\`\`$/, '').trim();
    }

    const parsed: AIAnalysisResult = JSON.parse(jsonString);
    
    // Validate basic fields
    if (!parsed.intent || !parsed.sentiment || typeof parsed.confidence !== 'number') {
      console.warn('[AI Analyze] Invalid JSON format returned by AI', parsed);
      return FALLBACK_RESULT;
    }

    const duration = Date.now() - startTime;
    const truncatedInput = content.length > 100 ? content.substring(0, 100) + '...' : content;
    
    console.log(`[AI Analyze] Input: "${truncatedInput}" | Output: ${JSON.stringify(parsed)} | Time: ${duration}ms`);

    return parsed;
  } catch (error: any) {
    console.error(`[AI Analyze] Failed to analyze content:`, error.message);
    return FALLBACK_RESULT;
  }
};
