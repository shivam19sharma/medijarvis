'use client';

import { useState, useEffect, useRef } from 'react';
import { HeartPulse, ArrowRight, Volume2 } from 'lucide-react';
import { callGemini, parseJSON } from '@/lib/gemini';
import {
  addSymptomLog,
  addNotification,
  mergePatientData,
} from '@/lib/patient-store';
import { usePatient } from '@/hooks/usePatient';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import VoiceButton from '@/components/voice-button';

const LANGUAGES = [
  { code: 'en-US', label: 'English 🇬🇧' },
  { code: 'hi-IN', label: 'हिंदी 🇮🇳' },
  { code: 'ta-IN', label: 'தமிழ் 🇮🇳' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ 🇮🇳' },
];

const QUICK_ACTIONS = [
  'How am I doing today?',
  'Explain my medications',
  'What should I avoid eating?',
  'I have a new symptom',
  'Is my condition improving?',
  'When should I call my doctor?',
];

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

function getTime(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function PatientPage() {
  const { patient } = usePatient();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentLang, setCurrentLang] = useState('en-US');
  const [showAlert, setShowAlert] = useState(false);
  const [toast, setToast] = useState<{ severity: number; summary: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const alertAudioRef = useRef<HTMLAudioElement | null>(null);

  // Initialise alert audio (loads /alert.mp3 if present, else uses Web Audio beep)
  useEffect(() => {
    const audio = new Audio('/alert.mp3');
    audio.volume = 0.8;
    audio.preload = 'auto';
    alertAudioRef.current = audio;
  }, []);

  const triggerAlert = () => {
    // 1. Try MP3
    if (alertAudioRef.current) {
      alertAudioRef.current.currentTime = 0;
      alertAudioRef.current.play().catch(() => {
        // 2. Fallback: Web Audio API beep
        try {
          const ctx = new AudioContext();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = 'square';
          osc.frequency.setValueAtTime(880, ctx.currentTime);
          gain.gain.setValueAtTime(0.3, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 0.8);
          // Repeat twice
          setTimeout(() => {
            const ctx2 = new AudioContext();
            const osc2 = ctx2.createOscillator();
            const gain2 = ctx2.createGain();
            osc2.connect(gain2);
            gain2.connect(ctx2.destination);
            osc2.type = 'square';
            osc2.frequency.setValueAtTime(1100, ctx2.currentTime);
            gain2.gain.setValueAtTime(0.3, ctx2.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.001, ctx2.currentTime + 0.6);
            osc2.start(ctx2.currentTime);
            osc2.stop(ctx2.currentTime + 0.6);
          }, 900);
        } catch {}
      });
    }
    // 3. Vibration (mobile)
    if ('vibrate' in navigator) {
      navigator.vibrate([300, 100, 300, 100, 600]);
    }
  };

  const { transcript, isListening, startListening, stopListening } = useSpeechRecognition(currentLang);
  const { speak } = useSpeechSynthesis();

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Set input from transcript
  useEffect(() => {
    if (transcript) setInputText(transcript);
  }, [transcript]);

  // Initial greeting
  useEffect(() => {
    setMessages([
      {
        role: 'assistant',
        content: `Hello ${patient.secondary?.name ?? 'there'}! I'm MediJarvis, your personal health companion. How are you feeling today? You can ask me anything about your health, medications, or symptoms.`,
        timestamp: getTime(),
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showToast = (severity: number, summary: string) => {
    setToast({ severity, summary });
    setTimeout(() => setToast(null), 5000);
  };

  const handleSend = async (overrideText?: string) => {
    const text = overrideText ?? inputText.trim();
    if (!text || isLoading) return;

    setInputText('');

    const userMsg: Message = {
      role: 'user',
      content: text,
      timestamp: getTime(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    const systemInstruction = `You are MediJarvis, a warm and caring health companion speaking directly to a patient.
Patient's complete data: ${JSON.stringify(patient, null, 2)}

RULES:
1. Respond warmly and simply — like a caring friend who is also a nurse. Never use intimidating medical jargon. Be reassuring and clear.
2. Personalise every response using their data — reference their specific conditions, medications, or history only where genuinely helpful and relevant.
3. Detect the language of the patient's message and respond in THE SAME LANGUAGE. If Hindi: respond in Hindi. If Tamil: respond in Tamil. If Kannada: respond in Kannada. Default: English.
4. Assess symptom severity 1-10 silently (do NOT mention the score in your reply):
   - Consider: urgency, patient's risk factors (Lupus + Pregnancy = baseline +2)
   - 7+ = notify doctor
5. Return ONLY raw JSON (absolutely no markdown, backticks, or extra text):
   {
     "reply": "<warm response in patient's language>",
     "severity_score": <0-10>,
     "symptom_summary": "<one sentence clinical English summary>"
   }
   severity_score: 0 if no symptoms mentioned (general question)
6. If severity_score >= 7, include in reply (in patient's language): "I'm alerting your doctor right away. Please press the nurse call button if you feel worse."
7. Be concise — 3-4 sentences for answers, 2-3 for acknowledgements.`;

    try {
      const raw = await callGemini(text, systemInstruction, 0.3);
      const parsed = parseJSON<{ reply: string; severity_score: number; symptom_summary: string }>(raw);

      const replyText = parsed?.reply ?? raw;
      const severityScore = parsed?.severity_score ?? 0;
      const symptomSummary = parsed?.symptom_summary ?? text;

      const aiMsg: Message = {
        role: 'assistant',
        content: replyText,
        timestamp: getTime(),
      };
      setMessages((prev) => [...prev, aiMsg]);
      speak(replyText, currentLang);

      if (severityScore > 0) {
        addSymptomLog({
          timestamp: new Date().toISOString(),
          symptom: symptomSummary,
          severity_score: severityScore,
          source: 'patient_chat',
        });
      }

      if (severityScore >= 7) {
        addNotification({
          timestamp: new Date().toLocaleString('en-IN'),
          message: symptomSummary,
          severity: severityScore,
          seen: false,
        });

        // Update current_severity if higher
        if (severityScore > patient.current_severity) {
          mergePatientData({ current_severity: severityScore });
        }

        setShowAlert(true);
        setTimeout(() => setShowAlert(false), 6000);
        showToast(severityScore, symptomSummary);
        triggerAlert();
      }
    } catch (err: any) {
      const errMsg: Message = {
        role: 'assistant',
        content: 'I apologize, I encountered an issue processing your message. Please try again.',
        timestamp: getTime(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 flex flex-col min-h-[calc(100vh-4rem)]">
      {/* Emergency Alert Overlay */}
      {showAlert && (
        <>
          {/* Flashing red border */}
          <div className="fixed inset-0 z-50 pointer-events-none border-4 border-rose-500 rounded-none"
            style={{ animation: 'alert-flash 0.5s ease-in-out infinite alternate' }} />
          {/* Full-screen dimmed overlay with big warning */}
          <div className="fixed inset-0 z-[49] pointer-events-none flex items-start justify-center pt-24">
            <div className="bg-rose-950/95 border-2 border-rose-500 rounded-2xl px-8 py-5 flex items-center gap-4 shadow-2xl shadow-rose-900/60"
              style={{ animation: 'alert-flash 0.6s ease-in-out infinite alternate' }}>
              <span className="text-rose-400 text-3xl">🚨</span>
              <div>
                <p className="text-rose-300 font-mono font-bold text-lg tracking-widest">CRITICAL ALERT</p>
                <p className="text-rose-400/80 font-mono text-sm">Doctor is being notified immediately</p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-rose-950/90 border border-rose-500/50 rounded-xl px-5 py-3 backdrop-blur-sm">
          <p className="text-rose-400 font-mono text-sm font-bold">🚨 DOCTOR NOTIFIED</p>
          <p className="text-rose-300 text-xs mt-1">Severity {toast.severity}/10 — {toast.summary}</p>
        </div>
      )}

      {/* Header */}
      <div className="text-center mb-6">
        <div className="flex items-center justify-center gap-2 mb-2">
          <HeartPulse className="text-rose-400 w-7 h-7" />
          <h1 className="text-xl font-mono font-bold text-rose-400 tracking-widest">
            MEDIJARVIS COMPANION
          </h1>
        </div>
        <p className="text-slate-500 text-sm">Your personal health assistant — always here</p>
      </div>

      {/* Greeting Card */}
      <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl p-4 text-center mb-4">
        <p className="text-violet-300 font-medium">
          Hello, {patient.secondary?.name ?? 'there'}. How are you feeling today?
        </p>
        {patient.conditions.length > 0 && (
          <p className="text-slate-500 text-xs mt-1 font-mono">
            {patient.conditions.join(' · ')}
          </p>
        )}
      </div>

      {/* Language Selector */}
      <div className="flex justify-center mb-4">
        <select
          value={currentLang}
          onChange={(e) => setCurrentLang(e.target.value)}
          className="bg-slate-900 border border-slate-700 text-slate-300 font-mono text-sm rounded-xl px-4 py-2 outline-none focus:border-violet-500/50"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto mb-4 space-y-1">
        {messages.map((msg, idx) => (
          msg.role === 'user' ? (
            <div key={idx} className="flex justify-end mb-4">
              <div className="max-w-xs bg-sky-500/10 border border-sky-500/20 rounded-2xl rounded-tr-sm px-4 py-3">
                <p className="text-slate-200 text-sm">{msg.content}</p>
                <p className="text-slate-600 font-mono text-xs mt-1 text-right">{msg.timestamp}</p>
              </div>
            </div>
          ) : (
            <div key={idx} className="flex gap-2 mb-4">
              <div className="w-8 h-8 rounded-full bg-violet-500/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0 mt-1">
                <span className="text-violet-400 font-mono text-xs font-bold">MJ</span>
              </div>
              <div className="max-w-sm bg-violet-500/10 border border-violet-500/20 rounded-2xl rounded-tl-sm px-4 py-3">
                <p className="text-slate-200 text-sm">{msg.content}</p>
                <div className="flex items-center gap-2 mt-2">
                  <p className="text-slate-600 font-mono text-xs">{msg.timestamp}</p>
                  <button
                    onClick={() => speak(msg.content, currentLang)}
                    className="text-slate-600 hover:text-violet-400 transition-colors"
                  >
                    <Volume2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )
        ))}

        {isLoading && (
          <div className="flex gap-2 mb-4">
            <div className="w-8 h-8 rounded-full bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
              <span className="text-violet-400 font-mono text-xs font-bold">MJ</span>
            </div>
            <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl rounded-tl-sm px-4 py-4">
              <div className="flex gap-1 items-center">
                {[0, 0.15, 0.3].map((delay, i) => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-full bg-violet-500"
                    style={{
                      animation: 'waveform-bar 1s ease-in-out infinite',
                      animationDelay: `${delay}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={scrollRef} />
      </div>

      {/* Quick Action Chips */}
      <div className="overflow-x-auto flex gap-2 pb-2 mb-3 no-scrollbar">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action}
            onClick={() => handleSend(action)}
            disabled={isLoading}
            className="flex-shrink-0 bg-slate-800 border border-slate-700 text-slate-400 font-mono text-xs px-3 py-2 rounded-full hover:border-violet-500/50 hover:text-violet-300 cursor-pointer transition-all whitespace-nowrap disabled:opacity-50"
          >
            {action}
          </button>
        ))}
      </div>

      {/* Input Row */}
      <div className="flex items-center gap-3 bg-slate-900 border border-slate-700/50 rounded-2xl p-3">
        <VoiceButton
          size="sm"
          color="violet"
          isListening={isListening}
          onClick={isListening ? stopListening : startListening}
        />
        <input
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Type or speak your message..."
          className="flex-1 bg-transparent font-mono text-sm text-slate-200 placeholder:text-slate-600 outline-none"
        />
        <button
          onClick={() => handleSend()}
          disabled={isLoading || !inputText.trim()}
          className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-2 rounded-xl hover:bg-rose-500/20 transition-colors disabled:opacity-50"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
