import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { prompt, systemPrompt, imageBase64, mimeType } = await req.json();
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    const getFallbackResponse = () => {
      const isJsonRequest = prompt?.includes('raw JSON');
      if (isJsonRequest) {
        return NextResponse.json({
          text: `{"primary":{"pulse":92,"breathing":"Labored","SpO2":97,"consciousness":"Alert","BP":"130/85","temperature":"37.8°C"},"secondary":{"name":"Priya Sharma","age":34,"blood_group":"B+","weight":"68kg","allergies":["Penicillin","NSAIDs"],"current_medications":["Hydroxychloroquine 200mg","Folic Acid 5mg"],"emergency_contact":"Ramesh Sharma +91-9845001234"},"conditions":["Lupus (SLE)","Pregnancy 28 weeks","Mild Anemia"],"history":{"past_illnesses":"Recurrent UTIs","surgeries":"Appendectomy","family_history":"Mother Diabetes, Father Hypertension"}}`
        });
      }
      return NextResponse.json({
        text: `[DEMO MODE — AI Offline or API Key Invalid]\n\nThis is a simulated MediJarvis response. In production, the AI would analyze the patient's complete medical record and provide clinical guidance here.\n\nAI-assisted guidance only. Final clinical decision rests with the attending physician.`
      });
    };

    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return getFallbackResponse();
    }

    const userParts: any[] = [{ text: prompt }];
    if (imageBase64 && mimeType) {
      userParts.push({
        inlineData: {
          mimeType,
          data: imageBase64,
        },
      });
    }

    const body = {
      contents: [
        ...(systemPrompt ? [{ role: 'user', parts: [{ text: systemPrompt }] }, { role: 'model', parts: [{ text: 'Understood. I am MediJarvis, ready to assist.' }] }] : []),
        { role: 'user', parts: userParts },
      ],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 2048,
      },
    };

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      console.error('Gemini API error, falling back to mock data:', await response.text());
      return getFallbackResponse();
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    return NextResponse.json({ text });
  } catch (err) {
    console.error('Gemini route error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
