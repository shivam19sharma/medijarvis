# MediJarvis — AI-Powered Clinical Intelligence System

## What is this?
MediJarvis is an AI healthcare assistant with three modules:
- **Intake Terminal**: Capture patient data via AI image scanning or voice
- **Doctor Command**: Voice-driven clinical queries and AI treatment suggestions
- **Patient Companion**: Multilingual patient chatbot with real-time doctor alerts

## Setup

### 1. Get your free Gemini API key
1. Go to https://aistudio.google.com
2. Sign in with your Google account
3. Click "Get API Key" → "Create API key in new project"
4. Copy the key

### 2. Configure environment
Create `.env.local` in the project root:
```
NEXT_PUBLIC_GEMINI_API_KEY=your_key_here
```

### 3. Install & Run
```bash
npm install
npm run dev
```
Open http://localhost:3000

## Demo Flow (90 seconds)
1. Visit `/intake` → drag any image onto the drop zone → watch AI extract fields
2. Click "VOICE ACQUISITION" → say "pulse 90, patient has PCOS, 20 weeks pregnant"
3. Visit `/doctor` → click "Suggest Treatment" → see contraindication analysis
4. Visit `/patient` → type "I have severe chest pain and can't breathe"
5. Watch severity 9/10 fire → doctor alert panel shows notification

## Architecture
- **Frontend**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **AI**: Gemini 2.5 Flash (text + vision) — ONE free API key
- **State**: localStorage with custom events for cross-tab sync
- **Voice**: Web Speech API (recognition + synthesis) — no extra cost

## Free Tier
- Gemini 2.5 Flash: 1,500 requests/day free
- No other APIs needed
- No cloud services required
- Runs entirely in the browser

## Pre-loaded Demo Patient
Priya Sharma, 34y — Lupus (SLE) + Pregnancy 28 weeks + Mild Anemia
High-risk combination to showcase contraindication detection.
