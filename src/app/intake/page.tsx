'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  ScanLine, Mic, MicOff, Upload,
  Activity, Thermometer, Heart, Droplets, Wind, Brain, Phone, Pill, ShieldAlert, Stethoscope
} from 'lucide-react';
import { usePatient } from '@/hooks/usePatient';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Patient } from '@/lib/patientSchema';

const LANGUAGES = [
  { code: 'en-US', label: 'English 🇬🇧' },
  { code: 'hi-IN', label: 'हिंदी 🇮🇳' },
  { code: 'ta-IN', label: 'தமிழ்' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
];

type IntakeData = Partial<Pick<Patient, 'primary' | 'secondary' | 'conditions' | 'history'>>;

function computeCompleteness(patient: Patient): number {
  let filled = 0;
  const total = 10;
  if (patient.secondary.name) filled++;
  if (patient.secondary.age) filled++;
  if (patient.secondary.blood_group) filled++;
  if (patient.primary.pulse) filled++;
  if (patient.primary.BP) filled++;
  if (patient.primary.SpO2) filled++;
  if (patient.primary.temperature) filled++;
  if (patient.conditions.length > 0) filled++;
  if ((patient.secondary.allergies?.length ?? 0) > 0) filled++;
  if ((patient.secondary.current_medications?.length ?? 0) > 0) filled++;
  return Math.round((filled / total) * 100);
}

function conditionColor(c: string) {
  const lower = c.toLowerCase();
  if (lower.includes('pregnan')) return 'bg-violet-500/20 text-violet-300 border-violet-500/30';
  if (lower.includes('lupus') || lower.includes('autoimmune')) return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
  if (lower.includes('anemia') || lower.includes('diabetes') || lower.includes('hypertension')) return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
  return 'bg-slate-700/50 text-slate-300 border-slate-600/50';
}

async function callGeminiParseText(text: string): Promise<IntakeData> {
  const prompt = `Extract medical intake data from the following spoken statement.
Return ONLY a raw JSON object (no markdown, no explanation) with:
primary (vitals), secondary (name, age, blood_group, allergies as array, current_medications as array, emergency_contact),
conditions (array of strings — include ALL chronic conditions mentioned: PCOS, PCOD, Lupus, Pregnancy with trimester if mentioned, diabetes, hypertension, thyroid, autoimmune diseases, etc.),
history (past_illnesses, surgeries, family_history).
Return raw JSON only. Text: ${text}`;

  const res = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  const data = await res.json();
  const raw = data.text?.replace(/```json\n?|\n?```/g, '').trim() ?? '{}';
  try { return JSON.parse(raw); } catch { return {}; }
}

async function callGeminiParseImage(base64: string, mimeType: string): Promise<IntakeData> {
  const prompt = `Look at this hospital admission form image. Extract all information and return ONLY raw JSON with: primary (vitals), secondary (name, age, allergies as array, medications as array), conditions (array of ALL conditions — PCOS, PCOD, Lupus, Pregnancy with trimester, diabetes, hypertension, etc.), history (past illnesses, surgeries, family history). No markdown, no explanation.`;

  const res = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, imageBase64: base64, mimeType }),
  });
  const data = await res.json();
  const raw = data.text?.replace(/```json\n?|\n?```/g, '').trim() ?? '{}';
  try { return JSON.parse(raw); } catch { return {}; }
}

export default function IntakePage() {
  const { patient, mergeIntakeData } = usePatient();
  const [scanning, setScanning] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lang, setLang] = useState('en-US');
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const completeness = computeCompleteness(patient);

  const processFile = useCallback(async (file: File) => {
    setScanning(true);
    try {
      const reader = new FileReader();
      const { base64, mimeType } = await new Promise<{base64: string, mimeType: string}>((resolve, reject) => {
        reader.onload = e => {
          const result = e.target?.result as string;
          const match = result.match(/^data:(image\/[a-zA-Z+]+|application\/pdf);base64,(.*)$/);
          if (match) {
            resolve({ mimeType: match[1], base64: match[2] });
          } else {
            resolve({ mimeType: file.type || 'image/jpeg', base64: result.split(',')[1] });
          }
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const parsed = await callGeminiParseImage(base64, mimeType);
      const fieldCount = Object.values(parsed).flat().filter(Boolean).length;
      mergeIntakeData(parsed as IntakeData);
      toast.success(`INTAKE COMPLETE — ${fieldCount} fields extracted`, {
        description: 'Patient record updated from document',
      });
    } catch (err) {
      toast.error('OCR failed. Please try again.');
      console.error(err);
    } finally {
      setScanning(false);
    }
  }, [mergeIntakeData]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const startVoice = () => {
    if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      toast.error('Speech recognition not supported in this browser. Use Chrome.');
      return;
    }
    const SR = (window.SpeechRecognition || (window as unknown as {webkitSpeechRecognition: typeof SpeechRecognition}).webkitSpeechRecognition);
    const recognition = new SR();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognitionRef.current = recognition;
    setListening(true);
    setTranscript('');

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      const t = Array.from(e.results).map(r => r[0].transcript).join(' ');
      setTranscript(t);
    };

    recognition.onend = async () => {
      setListening(false);
      const finalTranscript = transcript || recognitionRef.current?.toString() || '';
      if (finalTranscript.trim()) {
        setScanning(true);
        const parsed = await callGeminiParseText(finalTranscript);
        mergeIntakeData(parsed as IntakeData);
        setScanning(false);

        const msg = `Intake recorded. Patient ${parsed.secondary?.name ?? 'data'} has been updated.`;
        window.speechSynthesis?.speak(new SpeechSynthesisUtterance(msg));
        toast.success('VOICE INTAKE COMPLETE');
      }
    };

    recognition.onerror = () => { setListening(false); toast.error('Voice recognition error.'); };
    recognition.start();
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const severity = patient.current_severity;
  const severityLabel = severity >= 7 ? 'CRITICAL' : severity >= 4 ? 'MODERATE' : 'STABLE';
  const severityColor = severity >= 7 ? 'bg-rose-500/20 text-rose-400 border-rose-500/40' : severity >= 4 ? 'bg-amber-500/20 text-amber-400 border-amber-500/40' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#09090b] px-6 py-8">
      <div className="max-w-screen-xl mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <ScanLine className="w-6 h-6 text-sky-400" />
            <h1 className="font-mono text-2xl font-bold text-sky-400 tracking-widest">
              INTAKE TERMINAL<span className="animate-blink ml-1 text-sky-300">_</span>
            </h1>
          </div>
          <p className="text-slate-500 font-mono text-xs tracking-wider ml-9">Primary data acquisition module</p>
          <div className="mt-4 flex items-center gap-3 ml-9">
            <Progress value={completeness} className="h-1.5 flex-1 max-w-xs bg-slate-800 [&>div]:bg-sky-500" />
            <span className="font-mono text-xs text-sky-400">{completeness}% COMPLETE</span>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* LEFT: Input methods */}
          <div className="flex flex-col gap-6">
            {/* OCR Upload */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
              <div className="hud-panel-cyan p-6">
                <h2 className="font-mono text-sm font-semibold text-sky-400 tracking-widest mb-4 flex items-center gap-2">
                  <Upload className="w-4 h-4" /> OCR DOCUMENT SCAN
                </h2>

                {/* Drop Zone */}
                <div
                  className={`relative rounded-2xl border-2 border-dashed p-12 flex flex-col items-center gap-4 transition-all duration-200 cursor-pointer ${
                    dragOver ? 'border-sky-400 bg-sky-500/10' : 'border-slate-600 hover:border-sky-500 bg-slate-900/50 hover:bg-sky-500/5'
                  }`}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current?.click()}
                >
                  <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleFileChange} />

                  <AnimatePresence mode="wait">
                    {scanning ? (
                      <motion.div key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4">
                        <div className="relative w-16 h-16">
                          <div className="absolute inset-0 border-2 border-sky-500/30 rounded-xl" />
                          <div className="absolute top-0 left-0 right-0 h-0.5 bg-sky-400 animate-scan" />
                          <ScanLine className="w-8 h-8 text-sky-400 absolute inset-0 m-auto" />
                        </div>
                        <span className="font-mono text-sky-400 text-sm tracking-wider animate-pulse">ANALYZING DOCUMENT...</span>
                      </motion.div>
                    ) : (
                      <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3">
                        <ScanLine className={`w-12 h-12 ${dragOver ? 'text-sky-300' : 'text-sky-500'} transition-colors`} />
                        <span className="font-mono text-sm font-semibold text-slate-300 tracking-wider">DROP ADMISSION FORM IMAGE</span>
                        <span className="text-slate-500 text-xs text-center">JPG, PNG, PDF supported · AI-powered extraction</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>

            {/* Voice Intake */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
              <div className="hud-panel p-6">
                <h2 className="font-mono text-sm font-semibold text-sky-400 tracking-widest mb-4 flex items-center gap-2">
                  <Mic className="w-4 h-4" /> VOICE INTAKE
                </h2>

                {/* Language selector */}
                <div className="flex gap-2 mb-5 flex-wrap">
                  {LANGUAGES.map(l => (
                    <button
                      key={l.code}
                      onClick={() => setLang(l.code)}
                      className={`px-3 py-1 rounded-full font-mono text-xs transition-all border ${
                        lang === l.code
                          ? 'bg-sky-500/20 text-sky-400 border-sky-500/50'
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>

                {/* Mic button */}
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    {listening && (
                      <>
                        <div className="absolute inset-0 rounded-full border-2 border-sky-400 animate-pulse-ring scale-110 opacity-60" />
                        <div className="absolute inset-0 rounded-full border-2 border-sky-400 animate-pulse-ring scale-125 opacity-40" style={{ animationDelay: '0.5s' }} />
                      </>
                    )}
                    <button
                      onClick={listening ? stopVoice : startVoice}
                      className={`relative w-24 h-24 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                        listening
                          ? 'bg-sky-500/20 border-sky-400 shadow-[0_0_30px_rgba(56,189,248,0.3)]'
                          : 'bg-sky-500/10 border-sky-500/50 hover:border-sky-400 hover:bg-sky-500/20'
                      }`}
                    >
                      {listening ? <MicOff className="w-8 h-8 text-sky-300" /> : <Mic className="w-8 h-8 text-sky-400" />}
                    </button>
                  </div>
                  <span className="font-mono text-xs tracking-widest text-slate-400">
                    {scanning ? 'PROCESSING...' : listening ? 'LISTENING...' : 'TAP TO SPEAK'}
                  </span>
                </div>

                {/* Transcript */}
                {transcript && (
                  <div className="mt-4 rounded-xl bg-slate-950 border border-slate-700/50 p-4 font-mono text-xs text-slate-300 max-h-28 overflow-y-auto custom-scrollbar">
                    <span className="text-sky-500 mr-2">&gt;</span>{transcript}
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* RIGHT: Live Patient Card */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
            <div className="hud-panel p-6 h-full flex flex-col gap-5">
              {/* Patient Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-mono text-lg font-bold text-white">{patient.secondary.name || 'Unknown Patient'}</h2>
                  <p className="font-mono text-xs text-slate-500 mt-0.5">{patient.patient_id} · {patient.secondary.age ? `${patient.secondary.age} yrs` : '—'} · {patient.secondary.blood_group || '—'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full border font-mono text-xs font-bold ${severityColor}`}>{severityLabel}</span>
                  <Dialog>
                    <DialogTrigger 
                      render={<Button variant="outline" size="sm" className="font-mono text-xs border-slate-700 text-slate-400 hover:text-sky-400 hover:border-sky-500/50 bg-transparent" />}
                    >
                      VIEW FULL RECORD
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl bg-slate-950 border border-slate-700">
                      <DialogHeader>
                        <DialogTitle className="font-mono text-sky-400">RAW PATIENT RECORD</DialogTitle>
                      </DialogHeader>
                      <ScrollArea className="h-96">
                        <pre className="font-mono text-xs text-emerald-400 bg-black/50 rounded-xl p-4 overflow-x-auto">
                          {JSON.stringify(patient, null, 2)}
                        </pre>
                      </ScrollArea>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              {/* Vitals Grid */}
              <div>
                <h3 className="font-mono text-xs text-slate-500 tracking-widest mb-3 flex items-center gap-1"><Activity className="w-3 h-3" /> VITALS</h3>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { icon: Heart, label: 'PULSE', value: patient.primary.pulse ? `${patient.primary.pulse} bpm` : '—', color: 'text-rose-400' },
                    { icon: Droplets, label: 'SPO2', value: patient.primary.SpO2 ? `${patient.primary.SpO2}%` : '—', color: 'text-sky-400' },
                    { icon: Activity, label: 'BP', value: patient.primary.BP || '—', color: 'text-amber-400' },
                    { icon: Thermometer, label: 'TEMP', value: patient.primary.temperature || '—', color: 'text-orange-400' },
                    { icon: Wind, label: 'BREATHING', value: patient.primary.breathing || '—', color: 'text-cyan-400' },
                    { icon: Brain, label: 'CONSCIOUSNESS', value: patient.primary.consciousness || '—', color: 'text-violet-400' },
                  ].map(v => (
                    <div key={v.label} className="bg-slate-800/60 rounded-xl p-3 flex flex-col gap-1 border border-slate-700/30">
                      <div className="flex items-center gap-1">
                        <v.icon className={`w-3 h-3 ${v.color}`} />
                        <span className="font-mono text-[9px] text-slate-500 tracking-wider">{v.label}</span>
                      </div>
                      <span className={`font-mono text-sm font-bold ${v.color}`}>{v.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Conditions */}
              {patient.conditions.length > 0 && (
                <div>
                  <h3 className="font-mono text-xs text-slate-500 tracking-widest mb-2 flex items-center gap-1"><Stethoscope className="w-3 h-3" /> CONDITIONS</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {patient.conditions.map(c => (
                      <span key={c} className={`px-2 py-0.5 rounded-full text-xs font-mono border ${conditionColor(c)}`}>{c}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Medications */}
              {(patient.secondary.current_medications?.length ?? 0) > 0 && (
                <div>
                  <h3 className="font-mono text-xs text-slate-500 tracking-widest mb-2 flex items-center gap-1"><Pill className="w-3 h-3" /> MEDICATIONS</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {patient.secondary.current_medications?.map(m => (
                      <span key={m} className="px-2 py-0.5 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">{m}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Allergies */}
              {(patient.secondary.allergies?.length ?? 0) > 0 && (
                <div>
                  <h3 className="font-mono text-xs text-slate-500 tracking-widest mb-2 flex items-center gap-1"><ShieldAlert className="w-3 h-3" /> ALLERGIES</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {patient.secondary.allergies?.map(a => (
                      <span key={a} className="px-2 py-0.5 rounded-full text-xs font-mono bg-rose-500/10 text-rose-400 border border-rose-500/30">{a}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Emergency Contact */}
              {patient.secondary.emergency_contact && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-800/40 border border-slate-700/30">
                  <Phone className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                  <div>
                    <p className="font-mono text-[9px] text-slate-500 tracking-widest">EMERGENCY CONTACT</p>
                    <p className="font-mono text-xs text-slate-300">{patient.secondary.emergency_contact}</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
