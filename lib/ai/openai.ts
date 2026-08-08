import OpenAI from 'openai';

const apiKey = process.env.OPENAI_API_KEY
  || process.env.NINE_ROUTER_API_KEY
  || process.env.DEEPSEEK_API_KEY
  || '«redacted:sk-…»';

const baseURL = process.env.OPENAI_BASE_URL
  || process.env.NINE_ROUTER_BASE_URL
  || 'https://api.openai.com/v1';

export const openai = new OpenAI({
  apiKey,
  baseURL,
  timeout: 60_000,
  maxRetries: 2,
});

export const DEFAULT_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
export const PRO_MODEL = process.env.OPENAI_MODEL_PRO || 'gpt-4o';

export async function chatJSON<T = unknown>(params: {
  system: string;
  user: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}): Promise<T> {
  const completion = await openai.chat.completions.create({
    model: params.model || DEFAULT_MODEL,
    messages: [
      { role: 'system', content: params.system },
      { role: 'user', content: params.user }
    ],
    response_format: { type: 'json_object' },
    temperature: params.temperature ?? 0.7,
    max_tokens: params.maxTokens ?? 1500
  });
  const content = completion.choices[0]?.message?.content || '{}';
  try {
    return JSON.parse(content) as T;
  } catch {
    return {} as T;
  }
}
