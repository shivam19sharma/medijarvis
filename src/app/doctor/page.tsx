'use client';

import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Mic, MicOff, Brain, Bell, CheckCheck, Volume2, Copy,
  AlertTriangle, Pill, Zap, UserCheck, ChevronRight,
  Heart, Droplets, Thermometer, Activity,
} from 'lucide-react';
import { usePatient } from '@/hooks/usePatient';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';

const QUICK_COMMANDS = [
  'Current Vitals',
  'Suggest Treatment',
  'Check Allergies',
  'Any Alerts?',
  'Patient History',
];

const DOCTOR_SYSTEM_PROMPT = (patientJson: string) => `You are MediJarvis, an advanced clinical AI assistant integrated into a hospital management system. The current patient's complete data is:
${patientJson}

Rules:
1. Answer questions about this patient using their data.
2. Understand natural language synonyms — 'how old', 'what is the age', 'patient age' all mean the same thing.
3. For general medical questions, answer from clinical knowledge.
4. When asked for a suggested course of action, treatment, or recommendation:
   a. Scan ALL conditions in the patient record.
   b. Cross-reference with allergies and current medications.
   c. Flag ALL contraindications (e.g. NSAIDs contraindicated in Pregnancy and for this patient's allergy; Penicillin contraindicated).
   d. Identify compounding risks: Lupus + Pregnancy = very high risk category requiring dual specialist oversight.
   e. Structure response as:
      IMMEDIATE ACTIONS: [numbered list]
      MEDICATIONS TO CONSIDER: [list with reasoning]
      CONTRAINDICATED: [list with reason]
      RISK FLAGS: [list]
      SPECIALIST REFERRAL: [if needed, which specialists]
5. Always end with: 'AI-assisted guidance only. Final clinical decision rests with the attending physician.'
6. Be concise and clinical. No fluff.`;

function parseStructuredResponse(text: string) {
  const sections: Record<string, string[]> = {};
  const sectionPatterns = [
    { key: 'IMMEDIATE ACTIONS', pattern: /IMMEDIATE ACTIONS?[:：]\s*([\s\S]*?)(?=MEDICATIONS|CONTRAINDICATED|RISK FLAGS|SPECIALIST|AI-assisted|$)/i },
    { key: 'MEDICATIONS TO CONSIDER', pattern: /MEDICATIONS TO CONSIDER[:：]\s*([\s\S]*?)(?=CONTRAINDICATED|RISK FLAGS|SPECIALIST|AI-assisted|$)/i },
    { key: 'CONTRAINDICATED', pattern: /CONTRAINDICATED[:：]\s*([\s\S]*?)(?=RISK FLAGS|SPECIALIST|AI-assisted|$)/i },
    { key: 'RISK FLAGS', pattern: /RISK FLAGS?[:：]\s*([\s\S]*?)(?=SPECIALIST|AI-assisted|$)/i },
    { key: 'SPECIALIST REFERRAL', pattern: /SPECIALIST REFERRAL[:：]\s*([\s\S]*?)(?=AI-assisted|$)/i },
  ];

  let hasStructure = false;
  for (const { key, pattern } of sectionPatterns) {
    const match = text.match(pattern);
    if (match) {
      hasStructure = true;
      const content = match[1].trim();
      sections[key] = content.split('\n').map(l => l.replace(/^[\d\.\-\*\•]+\s*/, '').trim()).filter(Boolean);
    }
  }
  return hasStructure ? sections : null;
}

function TypewriterText({ text }: { text: string }) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useState(() => {
    setDisplayed('');
    setDone(false);
    let i = 0;
    const interval = setInterval(() => {
      setDisplayed(text.slice(0, i + 1));
      i++;
      if (i >= text.length) { clearInterval(interval); setDone(true); }
    }, 12);
    return () => clearInterval(interval);
  });

  return (
    <span className="font-mono text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
      {displayed}
      {!done && <span className="animate-blink text-sky-400">|</span>}
    </span>
  );
}

export default function DoctorPage() {
  const { patient, markAllSeen } = usePatient();
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [responseKey, setResponseKey] = useState(0);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const unseen = patient.notifications.filter(n => !n.seen).length;
  const alerts = patient.symptoms_log.filter(s => s.severity_score >= 7);

  const sendQuery = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setHistory(prev => [q, ...prev].slice(0, 5));

    try {
      const systemPrompt = DOCTOR_SYSTEM_PROMPT(JSON.stringify(patient, null, 2));
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: q, systemPrompt }),
      });
      const data = await res.json();
      setResponse(data.text || 'No response received.');
      setResponseKey(k => k + 1);
    } catch {
      toast.error('AI query failed');
    } finally {
      setLoading(false);
    }
  }, [patient]);

  const startVoice = () => {
    if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      toast.error('Use Chrome for voice support');
      return;
    }
    const SR = window.SpeechRecognition || (window as unknown as { webkitSpeechRecognition: typeof SpeechRecognition }).webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognitionRef.current = recognition;
    setListening(true);
    let interim = '';

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      interim = Array.from(e.results).map(r => r[0].transcript).join(' ');
      setQuery(interim);
    };
    recognition.onend = () => {
      setListening(false);
      if (interim.trim()) sendQuery(interim);
    };
    recognition.onerror = () => { setListening(false); };
    recognition.start();
  };

  const stopVoice = () => { recognitionRef.current?.stop(); setListening(false); };

  const speak = () => {
    if (response && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(response));
    }
  };

  const copyResponse = () => {
    navigator.clipboard.writeText(response);
    toast.success('Copied to clipboard');
  };

  const structured = response ? parseStructuredResponse(response) : null;
  const disclaimer = 'AI-assisted guidance only. Final clinical decision rests with the attending physician.';

  const condBadgeColor = (c: string) => {
    const l = c.toLowerCase();
    if (l.includes('pregnan')) return 'bg-violet-500/20 text-violet-300 border-violet-500/30';
    if (l.includes('lupus')) return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
    return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#09090b] px-6 py-8">
      <div className="max-w-screen-xl mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <Brain className="w-6 h-6 text-violet-400" />
            <h1 className="font-mono text-2xl font-bold text-violet-400 tracking-widest">DOCTOR COMMAND</h1>
            {/* EKG SVG */}
            <svg viewBox="0 0 120 20" className="w-24 h-5 ml-2">
              <polyline points="0,10 15,10 22,2 28,18 34,2 40,18 46,10 80,10 86,4 92,16 98,4 104,16 110,10 120,10"
                fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round"
                className="animate-ekg" style={{ strokeDasharray: 300, strokeDashoffset: 300 }} />
            </svg>
          </div>
          {/* Patient strip */}
          <div className="ml-9 flex flex-wrap items-center gap-3 mt-2">
            <span className="font-mono text-sm text-white font-semibold">{patient.secondary.name || 'Unknown'}</span>
            <span className="font-mono text-xs text-slate-500">Age {patient.secondary.age || '—'}</span>
            {patient.conditions.slice(0, 3).map(c => (
              <span key={c} className={`px-2 py-0.5 rounded-full text-xs font-mono border ${condBadgeColor(c)}`}>{c}</span>
            ))}
            <span className={`px-2 py-0.5 rounded-full text-xs font-mono border ${
              patient.current_severity >= 7 ? 'bg-rose-500/20 text-rose-400 border-rose-500/40' :
              patient.current_severity >= 4 ? 'bg-amber-500/20 text-amber-400 border-amber-500/40' :
              'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
            }`}>
              SEVERITY {patient.current_severity}/10
            </span>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT: Voice Command */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
            <div className="hud-panel-violet p-6 flex flex-col gap-5 h-full">
              <h2 className="font-mono text-xs font-semibold text-violet-400 tracking-widest">VOICE COMMAND</h2>

              {/* Big mic button */}
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  {listening && (
                    <>
                      <div className="absolute inset-0 rounded-full border-2 border-violet-400 animate-pulse-ring scale-110 opacity-60" />
                      <div className="absolute inset-0 rounded-full border-2 border-violet-400 animate-pulse-ring scale-125 opacity-40" style={{ animationDelay: '0.4s' }} />
                    </>
                  )}
                  <button
                    onClick={listening ? stopVoice : startVoice}
                    className={`relative w-24 h-24 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                      listening
                        ? 'bg-violet-500/20 border-violet-400 shadow-[0_0_30px_rgba(139,92,246,0.4)]'
                        : 'bg-violet-500/10 border-violet-500/50 hover:border-violet-400 hover:bg-violet-500/20'
                    }`}
                  >
                    {listening ? <MicOff className="w-8 h-8 text-violet-300" /> : <Mic className="w-8 h-8 text-violet-400" />}
                  </button>
                </div>

                {/* Waveform */}
                {listening && (
                  <div className="flex items-center gap-0.5 h-8">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <div
                        key={i}
                        className="w-1 bg-violet-400 rounded-full animate-wave-bar origin-bottom"
                        style={{ animationDelay: `${i * 0.07}s`, minHeight: '4px', maxHeight: '32px' }}
                      />
                    ))}
                  </div>
                )}

                <span className="font-mono text-xs tracking-widest text-slate-400">
                  {loading ? 'PROCESSING...' : listening ? 'LISTENING...' : 'SPEAK YOUR QUERY'}
                </span>
              </div>

              {/* Text input fallback */}
              <div className="flex gap-2">
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendQuery(query)}
                  placeholder="Type query..."
                  className="flex-1 bg-slate-800/60 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-300 placeholder-slate-600 focus:outline-none focus:border-violet-500/50"
                />
                <button onClick={() => sendQuery(query)} className="px-3 py-2 bg-violet-500/20 border border-violet-500/40 rounded-xl text-violet-400 hover:bg-violet-500/30 transition-all">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Quick commands */}
              <div>
                <p className="font-mono text-[9px] text-slate-600 tracking-widest mb-2">QUICK COMMANDS</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_COMMANDS.map(cmd => (
                    <button
                      key={cmd}
                      onClick={() => { setQuery(cmd); sendQuery(cmd); }}
                      className="px-2 py-1 rounded-full bg-slate-800/60 border border-slate-700/50 text-slate-400 hover:text-violet-300 hover:border-violet-500/40 font-mono text-[10px] transition-all"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>
              </div>

              {/* Query History */}
              {history.length > 0 && (
                <div>
                  <p className="font-mono text-[9px] text-slate-600 tracking-widest mb-2">RECENT QUERIES</p>
                  <div className="flex flex-col gap-1">
                    {history.map((h, i) => (
                      <div key={i} className="flex items-start gap-2 cursor-pointer hover:text-slate-200 transition-colors" onClick={() => { setQuery(h); sendQuery(h); }}>
                        <span className="text-sky-500 font-mono text-xs mt-0.5">&gt;</span>
                        <span className="font-mono text-xs text-slate-400 truncate">{h}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* CENTER: AI Response */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="lg:col-span-1">
            <div className="hud-panel p-6 flex flex-col gap-4 h-full" style={{ borderColor: 'rgba(139,92,246,0.2)' }}>
              <div className="flex items-center justify-between">
                <h2 className="font-mono text-xs font-semibold text-violet-400 tracking-widest flex items-center gap-2">
                  <Brain className="w-3 h-3" /> MEDIJARVIS RESPONSE
                </h2>
                {response && (
                  <div className="flex gap-2">
                    <button onClick={speak} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-violet-400 transition-all border border-slate-700">
                      <Volume2 className="w-3 h-3" />
                    </button>
                    <button onClick={copyResponse} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-sky-400 transition-all border border-slate-700">
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <ScrollArea className="flex-1 min-h-[400px]">
                <div className="bg-slate-950/80 border border-violet-500/20 rounded-2xl p-5 min-h-[380px]">
                  <AnimatePresence mode="wait">
                    {loading ? (
                      <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center h-48 gap-3">
                        <div className="flex items-center gap-1">
                          {[0, 1, 2].map(i => (
                            <div key={i} className="w-2 h-2 bg-violet-400 rounded-full animate-bounce-dot" style={{ animationDelay: `${i * 0.2}s` }} />
                          ))}
                        </div>
                        <span className="font-mono text-xs text-slate-500 animate-pulse">ANALYZING PATIENT DATA...</span>
                      </motion.div>
                    ) : !response ? (
                      <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center h-48 gap-3 text-center">
                        <Brain className="w-10 h-10 text-violet-500/30" />
                        <p className="font-mono text-xs text-slate-600">Speak a command or type a query<br />to get AI clinical guidance</p>
                      </motion.div>
                    ) : structured ? (
                      <motion.div key={`structured-${responseKey}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                        {structured['IMMEDIATE ACTIONS'] && (
                          <div>
                            <p className="font-mono text-xs font-bold text-rose-400 mb-2 flex items-center gap-1"><Zap className="w-3 h-3" /> IMMEDIATE ACTIONS</p>
                            {structured['IMMEDIATE ACTIONS'].map((item, i) => (
                              <div key={i} className="flex items-start gap-2 mb-1">
                                <span className="font-mono text-xs text-rose-500 font-bold w-4">{i + 1}.</span>
                                <span className="font-mono text-xs text-slate-300">{item}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {structured['MEDICATIONS TO CONSIDER'] && (
                          <div>
                            <p className="font-mono text-xs font-bold text-emerald-400 mb-2 flex items-center gap-1"><Pill className="w-3 h-3" /> MEDICATIONS</p>
                            {structured['MEDICATIONS TO CONSIDER'].map((item, i) => (
                              <div key={i} className="flex items-start gap-2 mb-1">
                                <span className="text-emerald-400 text-xs">✓</span>
                                <span className="font-mono text-xs text-slate-300">{item}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {structured['CONTRAINDICATED'] && (
                          <div>
                            <p className="font-mono text-xs font-bold text-rose-400 mb-2">⊘ CONTRAINDICATED</p>
                            {structured['CONTRAINDICATED'].map((item, i) => (
                              <div key={i} className="flex items-start gap-2 mb-1">
                                <span className="text-rose-400 text-xs line-through opacity-70">✗</span>
                                <span className="font-mono text-xs text-rose-300/70 line-through">{item}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {structured['RISK FLAGS'] && (
                          <div>
                            <p className="font-mono text-xs font-bold text-amber-400 mb-2 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> RISK FLAGS</p>
                            {structured['RISK FLAGS'].map((item, i) => (
                              <div key={i} className="flex items-start gap-2 mb-1">
                                <AlertTriangle className="w-3 h-3 text-amber-400 flex-shrink-0 mt-0.5" />
                                <span className="font-mono text-xs text-amber-300">{item}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {structured['SPECIALIST REFERRAL'] && (
                          <div>
                            <p className="font-mono text-xs font-bold text-sky-400 mb-2 flex items-center gap-1"><UserCheck className="w-3 h-3" /> SPECIALIST REFERRAL</p>
                            {structured['SPECIALIST REFERRAL'].map((item, i) => (
                              <div key={i} className="flex items-start gap-2 mb-1">
                                <span className="text-sky-400 text-xs">→</span>
                                <span className="font-mono text-xs text-slate-300">{item}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        <p className="font-mono text-[10px] text-slate-600 italic border-t border-slate-800 pt-3 mt-2">{disclaimer}</p>
                      </motion.div>
                    ) : (
                      <motion.div key={`raw-${responseKey}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <TypewriterText text={response} />
                        <p className="font-mono text-[10px] text-slate-600 italic border-t border-slate-800 pt-3 mt-4">{disclaimer}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </ScrollArea>
            </div>
          </motion.div>

          {/* RIGHT: Alert Center */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
            <div className="hud-panel p-6 flex flex-col gap-4 h-full">
              <div className="flex items-center justify-between">
                <h2 className="font-mono text-xs font-semibold text-rose-400 tracking-widest flex items-center gap-2">
                  <Bell className="w-3 h-3" /> PATIENT ALERTS
                  {unseen > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold">{unseen}</span>
                  )}
                </h2>
                {unseen > 0 && (
                  <button onClick={markAllSeen} className="font-mono text-[10px] text-slate-500 hover:text-slate-300 flex items-center gap-1 transition-colors">
                    <CheckCheck className="w-3 h-3" /> MARK ALL SEEN
                  </button>
                )}
              </div>

              <ScrollArea className="flex-1 min-h-[400px]">
                {alerts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-48 gap-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                      <CheckCheck className="w-5 h-5 text-emerald-400" />
                    </div>
                    <p className="font-mono text-xs text-emerald-400">ALL CLEAR</p>
                    <p className="font-mono text-[10px] text-slate-600">No high-severity alerts</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {alerts.map((alert, i) => {
                      const notif = patient.notifications.find(n => n.message === alert.symptom);
                      const unseen = notif && !notif.seen;
                      return (
                        <div key={i} className="relative rounded-xl bg-rose-900/20 border-l-2 border-rose-500 pl-3 pr-3 py-3 border border-rose-500/20">
                          {unseen && (
                            <div className="absolute top-3 right-3 w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                          )}
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-mono text-[9px] text-slate-500">
                              {new Date(alert.timestamp).toLocaleTimeString()}
                            </span>
                            <span className="font-mono text-[10px] text-rose-400 font-bold">SEV {alert.severity_score}/10</span>
                          </div>
                          <p className="font-mono text-xs text-slate-300">{alert.symptom}</p>
                          <Progress value={alert.severity_score * 10} className="mt-2 h-1 bg-slate-800 [&>div]:bg-rose-500" />
                        </div>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>

              {/* Vitals Quick Reference */}
              <div className="border-t border-slate-800 pt-4">
                <p className="font-mono text-[9px] text-slate-600 tracking-widest mb-2">CURRENT VITALS</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { icon: Heart, label: 'HR', value: patient.primary.pulse ? `${patient.primary.pulse}` : '—', unit: 'bpm', color: 'text-rose-400' },
                    { icon: Droplets, label: 'SPO2', value: patient.primary.SpO2 ? `${patient.primary.SpO2}` : '—', unit: '%', color: 'text-sky-400' },
                    { icon: Activity, label: 'BP', value: patient.primary.BP || '—', unit: '', color: 'text-amber-400' },
                    { icon: Thermometer, label: 'TEMP', value: patient.primary.temperature || '—', unit: '', color: 'text-orange-400' },
                  ].map(v => (
                    <div key={v.label} className="bg-slate-800/40 rounded-lg p-2 flex items-center gap-2 border border-slate-700/30">
                      <v.icon className={`w-3 h-3 ${v.color}`} />
                      <div>
                        <p className="font-mono text-[8px] text-slate-600">{v.label}</p>
                        <p className={`font-mono text-xs font-bold ${v.color}`}>{v.value}<span className="text-[9px] font-normal text-slate-500"> {v.unit}</span></p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
