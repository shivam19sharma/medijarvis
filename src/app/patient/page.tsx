'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Mic, MicOff, Send, Volume2, Heart, AlertCircle } from 'lucide-react';
import { usePatient } from '@/hooks/usePatient';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  timestamp: string;
}

const LANGUAGES = [
  { code: 'en-US', label: 'English 🇬🇧' },
  { code: 'hi-IN', label: 'हिंदी 🇮🇳' },
  { code: 'ta-IN', label: 'தமிழ்' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
];

const QUICK_ACTIONS = [
  'How am I doing today?',
  'Explain my medications',
  'Is my condition improving?',
  'What should I avoid?',
  'I have a new symptom',
];

const COMPANION_SYSTEM = (patientJson: string) => `You are MediJarvis, a warm, empathetic, and calm health companion speaking directly to a patient.
Patient's complete data: ${patientJson}

Rules:
1. Answer in a warm, simple, non-technical tone — like a caring nurse.
2. Personalise every response using the patient's data (reference their conditions, medications, history where relevant).
3. If they mention symptoms, silently assess severity 1-10.
4. Respond in the SAME LANGUAGE the patient used.
5. Return ONLY raw JSON (no markdown):
   {"reply": "<your response in the patient language>", "severity_score": <1-10>, "symptom_summary": "<one sentence English clinical summary>"}
6. For severity >= 7, your reply must include: "I'm notifying your doctor about this right away. Please stay calm."`;

export default function PatientPage() {
  const { patient, addSymptomLog } = usePatient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState('en-US');
  const [criticalAlert, setCriticalAlert] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const name = patient.secondary.name?.split(' ')[0] || 'there';

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{
        id: 'welcome',
        role: 'ai',
        text: `Hello, ${name}! 😊 I'm MediJarvis, your personal health companion. I'm here 24/7 to help you. How are you feeling today?`,
        timestamp: new Date().toISOString(),
      }]);
    }
  }, [name, messages.length]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim()) return;
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text: text.trim(),
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const systemPrompt = COMPANION_SYSTEM(JSON.stringify(patient, null, 2));
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text, systemPrompt }),
      });
      const data = await res.json();

      let reply = '';
      let severityScore = 1;
      let symptomSummary = 'Patient interaction';

      try {
        const raw = data.text?.replace(/```json\n?|\n?```/g, '').trim() ?? '{}';
        const parsed = JSON.parse(raw);
        reply = parsed.reply || data.text || 'I\'m here for you. Could you tell me more?';
        severityScore = Number(parsed.severity_score) || 1;
        symptomSummary = parsed.symptom_summary || text;
      } catch {
        reply = data.text || 'I\'m here for you. Could you tell me more?';
      }

      const aiMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'ai',
        text: reply,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, aiMsg]);

      // Log symptom
      addSymptomLog({ symptom: symptomSummary, severity_score: severityScore, source: 'patient_chat' });

      // Critical alert
      if (severityScore >= 7) {
        setCriticalAlert(true);
        setTimeout(() => setCriticalAlert(false), 6000);
      }

      // Speech synthesis
      if (window.speechSynthesis) {
        const utter = new SpeechSynthesisUtterance(reply);
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utter);
      }
    } catch {
      toast.error('AI companion unavailable. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [patient, addSymptomLog]);

  const startVoice = () => {
    if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      toast.error('Use Chrome for voice support');
      return;
    }
    const SR = window.SpeechRecognition || (window as unknown as { webkitSpeechRecognition: typeof SpeechRecognition }).webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognitionRef.current = recognition;
    setListening(true);
    let interim = '';

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      interim = Array.from(e.results).map(r => r[0].transcript).join(' ');
      setInput(interim);
    };
    recognition.onend = () => {
      setListening(false);
      if (interim.trim()) sendMessage(interim);
    };
    recognition.onerror = () => { setListening(false); };
    recognition.start();
  };

  const stopVoice = () => { recognitionRef.current?.stop(); setListening(false); };

  const speakMessage = (text: string) => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#09090b] flex flex-col items-center px-4 py-8">
      {/* Critical alert pulse ring overlay */}
      <AnimatePresence>
        {criticalAlert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 pointer-events-none z-50"
            style={{ boxShadow: 'inset 0 0 80px rgba(244,63,94,0.25)' }}
          />
        )}
      </AnimatePresence>

      <div className="w-full max-w-2xl flex flex-col h-[calc(100vh-8rem)] gap-4">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex-shrink-0">
          <div className="hud-panel-violet p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-violet-500/20 border border-violet-500/40 flex items-center justify-center">
                  <Heart className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <h1 className="font-mono font-bold text-violet-400 tracking-widest text-sm">MEDIJARVIS COMPANION</h1>
                  <p className="text-slate-500 text-xs">Your personal health assistant — available 24/7</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono text-xs text-slate-400">Hello, <span className="text-violet-300 font-semibold">{name}</span></p>
                <p className="text-slate-600 text-[10px]">How are you feeling today?</p>
              </div>
            </div>

            {/* Language selector */}
            <div className="flex gap-2 flex-wrap">
              {LANGUAGES.map(l => (
                <button
                  key={l.code}
                  onClick={() => setLang(l.code)}
                  className={`px-3 py-1 rounded-full font-mono text-xs transition-all border ${
                    lang === l.code
                      ? 'bg-violet-500/20 text-violet-300 border-violet-500/50'
                      : 'bg-slate-800/60 text-slate-500 border-slate-700 hover:border-slate-600'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Critical Alert */}
        <AnimatePresence>
          {criticalAlert && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Alert className="border-rose-500/50 bg-rose-500/10 text-rose-300">
                <AlertCircle className="h-4 w-4 text-rose-400" />
                <AlertDescription className="font-mono text-xs">
                  High-severity symptom detected. <strong>Your doctor has been notified immediately.</strong>
                </AlertDescription>
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat Area */}
        <div className="flex-1 hud-panel overflow-hidden">
          <div ref={scrollRef} className="h-full overflow-y-auto p-4 custom-scrollbar flex flex-col gap-3">
            {messages.map(msg => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} gap-2`}
              >
                {msg.role === 'ai' && (
                  <div className="w-7 h-7 rounded-full bg-violet-500/20 border border-violet-500/40 flex items-center justify-center flex-shrink-0 mt-1">
                    <span className="font-mono text-[10px] font-bold text-violet-400">M</span>
                  </div>
                )}
                <div className={`max-w-[75%] flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`rounded-2xl px-4 py-3 text-sm ${
                    msg.role === 'user'
                      ? 'bg-sky-500/20 border border-sky-500/30 rounded-tr-sm text-slate-200'
                      : 'bg-violet-500/10 border border-violet-500/20 rounded-tl-sm text-slate-200'
                  }`}>
                    <p className="leading-relaxed">{msg.text}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[9px] text-slate-600">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </span>
                    {msg.role === 'ai' && (
                      <button onClick={() => speakMessage(msg.text)} className="text-slate-600 hover:text-violet-400 transition-colors">
                        <Volume2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}

            {/* Typing indicator */}
            {loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start gap-2">
                <div className="w-7 h-7 rounded-full bg-violet-500/20 border border-violet-500/40 flex items-center justify-center flex-shrink-0">
                  <span className="font-mono text-[10px] font-bold text-violet-400">M</span>
                </div>
                <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex items-center gap-1">
                    {[0, 1, 2].map(i => (
                      <div key={i} className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce-dot" style={{ animationDelay: `${i * 0.2}s` }} />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex-shrink-0 flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
          {QUICK_ACTIONS.map(action => (
            <button
              key={action}
              onClick={() => sendMessage(action)}
              className="flex-shrink-0 px-3 py-1.5 rounded-full bg-slate-800/60 border border-slate-700/50 text-slate-400 hover:text-violet-300 hover:border-violet-500/40 hover:bg-violet-500/10 font-mono text-xs transition-all"
            >
              {action}
            </button>
          ))}
        </div>

        {/* Input Area */}
        <div className="flex-shrink-0 flex gap-3 items-center">
          {/* Voice button */}
          <div className="relative">
            {listening && (
              <div className="absolute inset-0 rounded-full border-2 border-violet-400 animate-pulse-ring scale-110 opacity-60" />
            )}
            <button
              onClick={listening ? stopVoice : startVoice}
              className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all ${
                listening
                  ? 'bg-violet-500/20 border-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.3)]'
                  : 'bg-slate-800 border-slate-700 hover:border-violet-500/50'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4 text-violet-300" /> : <Mic className="w-4 h-4 text-slate-400" />}
            </button>
          </div>

          <div className="flex-1 relative">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
              placeholder="Type a message or tap mic to speak..."
              className="w-full bg-slate-800/60 border border-slate-700 rounded-2xl px-4 py-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20 transition-all"
            />
          </div>

          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            className="w-12 h-12 rounded-full bg-violet-500/20 border border-violet-500/40 flex items-center justify-center hover:bg-violet-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4 text-violet-400" />
          </button>
        </div>
      </div>
    </div>
  );
}
