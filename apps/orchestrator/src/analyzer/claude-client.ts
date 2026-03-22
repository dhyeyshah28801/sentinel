import Groq from 'groq-sdk';
import { ClaudeAnalysisResponse, Severity, Anomaly } from '@sentinel/shared';

const MODEL = 'llama-3.3-70b-versatile';

// Lazy — initialized on first call so dotenv has already loaded
let _client: Groq | null = null;
function getClient(): Groq {
  if (!_client) {
    const key = process.env.GROQ_API_KEY;
    if (!key) throw new Error('GROQ_API_KEY is not set in your .env file');
    _client = new Groq({ apiKey: key });
  }
  return _client;
}

export interface AnalysisCallResult {
  response: ClaudeAnalysisResponse;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Call Groq with exponential backoff on 429 rate-limit errors */
async function generateWithRetry(prompt: string, maxRetries = 3): Promise<{ text: string; inputTokens: number; outputTokens: number }> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const completion = await getClient().chat.completions.create({
        model: MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
      });

      const text = completion.choices[0]?.message?.content ?? '';
      const inputTokens = completion.usage?.prompt_tokens ?? 0;
      const outputTokens = completion.usage?.completion_tokens ?? 0;
      return { text, inputTokens, outputTokens };
    } catch (err: unknown) {
      const status = (err as { status?: number }).status;
      if (status === 429 && attempt < maxRetries) {
        const waitMs = Math.pow(2, attempt + 1) * 5000;
        console.warn(`[ai-client] Rate limited — retrying in ${waitMs / 1000}s (attempt ${attempt + 1}/${maxRetries})`);
        await sleep(waitMs);
        continue;
      }
      throw err;
    }
  }
  throw new Error('Max retries exceeded for Groq API');
}

/** Send logs to Groq/Llama for analysis and return structured result */
export async function analyzeWithClaude(prompt: string): Promise<AnalysisCallResult> {
  const start = Date.now();
  const { text: rawText, inputTokens, outputTokens } = await generateWithRetry(prompt);
  const durationMs = Date.now() - start;

  // Strip markdown fences if the model adds them
  const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();

  let parsed: ClaudeAnalysisResponse;
  try {
    parsed = JSON.parse(cleaned) as ClaudeAnalysisResponse;
  } catch {
    parsed = {
      severity: 'warning' as Severity,
      summary: cleaned.substring(0, 500),
      anomalies: [] as Anomaly[],
      recommended_action: 'Review logs manually — AI response could not be parsed.',
      confidence: 0.3,
    };
  }

  return { response: parsed, inputTokens, outputTokens, durationMs };
}
