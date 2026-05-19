const MODEL = 'gemini-2.5-flash';
const BASE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

function friendlyGeminiError(status: number, body: string): string {
  if (status === 403) {
    return 'Gemini API access denied (403). Check that your NEXT_PUBLIC_GEMINI_API_KEY is valid and that the Gemini API is enabled in Google Cloud Console for your project.';
  }
  if (status === 429) {
    return 'Gemini API quota exceeded (429). Wait a moment and try again, or check your Google Cloud quotas.';
  }
  if (status === 400) {
    return `Gemini API bad request (400). ${body}`;
  }
  return `Gemini error: ${status} — ${body}`;
}

export async function callGemini(
  userPrompt: string,
  systemInstruction: string = '',
  temperature: number = 0.2
): Promise<string> {
  const key = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!key) throw new Error('Gemini API key not configured. Add NEXT_PUBLIC_GEMINI_API_KEY to your .env.local file.');

  const body: any = {
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: { temperature, maxOutputTokens: 2000 },
  };
  if (systemInstruction) {
    body.system_instruction = { parts: [{ text: systemInstruction }] };
  }

  const res = await fetch(`${BASE_URL}?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(friendlyGeminiError(res.status, errText));
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

export async function callGeminiWithImage(
  base64Data: string,
  mimeType: string,
  prompt: string
): Promise<string> {
  const key = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!key) throw new Error('Gemini API key not configured. Add NEXT_PUBLIC_GEMINI_API_KEY to your .env.local file.');

  const body = {
    contents: [
      {
        role: 'user',
        parts: [
          { inline_data: { mime_type: mimeType, data: base64Data } },
          { text: prompt },
        ],
      },
    ],
    generationConfig: { temperature: 0.1, maxOutputTokens: 2000 },
  };

  const res = await fetch(`${BASE_URL}?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(friendlyGeminiError(res.status, errText));
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

export function parseJSON<T>(raw: string): T | null {
  try {
    const cleaned = raw.replace(/```json\n?|```\n?/g, '').trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}
