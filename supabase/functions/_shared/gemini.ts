const GEMINI_MODEL = 'gemini-2.5-flash';

export interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

/**
 * Calls Google Gemini API strictly from Supabase Edge Functions.
 * GEMINI_API_KEY is read only from Edge Function secrets.
 */
export async function callGeminiJson<T>(params: {
  systemInstruction: string;
  parts: GeminiPart[];
  temperature?: number;
}): Promise<T> {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) {
    throw new Error('Server configuration error: GEMINI_API_KEY secret is not set.');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: params.systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: params.parts,
          },
        ],
        generationConfig: {
          temperature: params.temperature ?? 0.7,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.error('Gemini API HTTP error:', response.status, errText.slice(0, 300));
      if (response.status === 429) {
        throw new Error('AI service is temporarily busy. Please wait a moment and try again.');
      }
      throw new Error('AI generation failed. Please try again shortly.');
    }

    const payload = await response.json();
    const rawText: string | undefined =
      payload?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      throw new Error('AI returned an empty response. Please try regenerating.');
    }

    const cleanedJson = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    return JSON.parse(cleanedJson) as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('AI request timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
