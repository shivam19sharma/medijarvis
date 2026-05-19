'use client';
import PatientSearch from '@/components/patient-search';
import { useState, useEffect } from 'react';
import { Bell, Stethoscope, Volume2, Copy, Check, CheckCircle } from 'lucide-react';
import { callGemini } from '@/lib/gemini';
import { markAllNotificationsSeen, getUnseenCount } from '@/lib/patient-store';
import { usePatient } from '@/hooks/usePatient';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import EkgLine from '@/components/ekg-line';
import PatientSummaryCard from '@/components/patient-summary-card';
import VoiceButton from '@/components/voice-button';
import AiResponseRenderer from '@/components/ai-response-renderer';
import SeverityBadge from '@/components/severity-badge';

const QUICK_COMMANDS = [
  'Current vitals',
  'Suggest treatment',
  'Check allergies',
  'Any red flags?',
  'Patient history',
  'Drug interactions',
];

export default function DoctorPage() {
  const { patient } = usePatient();
  const [response, setResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [queryHistory, setQueryHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [unseenCount, setUnseenCount] = useState(0);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const { transcript, isListening, startListening, stopListening } = useSpeechRecognition('en-US');
  const { speak } = useSpeechSynthesis();

  useEffect(() => {
    setUnseenCount(getUnseenCount());
    const handler = () => setUnseenCount(getUnseenCount());
    window.addEventListener('patient-updated', handler);
    return () => window.removeEventListener('patient-updated', handler);
  }, []);

  // Process transcript when listening stops
  useEffect(() => {
    if (!isListening && transcript && !isLoading) {
      handleDoctorQuery(transcript);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening]);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDoctorQuery = async (query: string) => {
    if (!query.trim()) return;
    setQueryHistory((prev) => [query, ...prev].slice(0, 20));
    setIsLoading(true);
    setResponse('');

    const systemInstruction = `You are MediJarvis, an advanced clinical AI assistant in a hospital system.
Current patient complete data: ${JSON.stringify(patient, null, 2)}

CRITICAL RULES:
1. Answer patient-specific questions using ONLY the provided patient data.
2. Understand all natural language synonyms:
   - "how old" / "what is the age" / "patient age" / "age of patient" → same answer
   - "blood type" / "blood group" / "what blood" → same answer
   - "meds" / "medications" / "drugs" / "prescriptions" → same answer
   - "suggest" / "recommend" / "course of action" / "what should we do" / "treatment plan" / "what do you suggest" / "advise" → structured response
3. For general medical questions not in the patient data: answer from clinical knowledge.
4. When triggered for suggestions/treatment/recommendations, structure EXACTLY as:

IMMEDIATE ACTIONS:
1. [action]
2. [action]

MEDICATIONS TO CONSIDER:
- [medication]: [clinical reasoning]

CONTRAINDICATED:
- [drug/class]: [reason — always cross-check with patient allergies: ${patient.secondary?.allergies?.join(', ')} and conditions]
Special contraindication rules:
  * Pregnancy (any trimester): NO NSAIDs, NO ACE inhibitors (2nd/3rd trimester), NO tetracyclines, NO live vaccines, caution with all new medications
  * Lupus: careful with immunosuppressants, consider flare risk
  * Anemia: check iron absorption interactions
  * Always check patient allergy list against any suggestion

RISK FLAGS:
- [flag]: [clinical reasoning + severity]
Special risk rules:
  * Lupus + Pregnancy = VERY HIGH RISK — mandatory dual specialist (rheumatology + OB-GYN)
  * Any allergy to suggested medication class = flag immediately
  * Elevated pulse + labored breathing in Lupus patient = flag for possible flare

SPECIALIST REFERRAL:
- [specialist]: [specific reason]

AI-assisted guidance only. Final clinical decision rests with the attending physician.

5. For non-suggestion queries: answer in 2-4 sentences. Concise and clinical. Format data values in clear readable form.`;

    try {
      const result = await callGemini(query, systemInstruction, 0.2);
      setResponse(result);
      // Speak truncated version
      speak(result.slice(0, 300), 'en-US');
    } catch (err: any) {
      showToast('error', err.message ?? 'Query failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(response);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 p-8 max-w-screen-2xl mx-auto">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 font-mono text-sm px-5 py-3 rounded-xl border backdrop-blur-sm
          ${toast.type === 'success'
            ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-400'
            : 'bg-rose-950/80 border-rose-500/40 text-rose-400'
          }`}>
          {toast.msg}
        </div>
      )}

      {/* Page Header */}
      <div className="lg:col-span-4 flex items-center gap-4 mb-2">
        <PatientSearch showNewAdmission />
        <h1 className="text-2xl font-mono font-bold text-violet-400 tracking-widest">DOCTOR COMMAND</h1>
        <EkgLine />
        <div className="ml-auto">
          <PatientSummaryCard patient={patient} compact />
        </div>
      </div>

      {/* LEFT — Voice Interface */}
      <div className="lg:col-span-1">
        <div className="bg-slate-900 border border-slate-700/50 rounded-2xl p-6">
          <p className="font-mono text-xs text-slate-500 uppercase tracking-widest mb-6">VOICE COMMAND</p>

          <div className="flex justify-center">
            <VoiceButton
              size="lg"
              color="violet"
              isListening={isListening}
              onClick={isListening ? stopListening : startListening}
            />
          </div>

          {isListening && (
            <div className="flex items-center justify-center gap-1 h-8 mt-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="w-1 bg-sky-400 rounded-full"
                  style={{
                    height: '4px',
                    transformOrigin: 'bottom',
                    animation: 'waveform-bar 0.8s ease-in-out infinite',
                    animationDelay: `${i * 0.07}s`,
                  }}
                />
              ))}
            </div>
          )}

          <p className="font-mono text-sm text-slate-400 mt-3 text-center">
            {isListening ? (
              <span className="text-violet-400 animate-pulse">● LISTENING...</span>
            ) : isLoading ? (
              <span className="text-sky-400">PROCESSING...</span>
            ) : (
              'TAP TO SPEAK'
            )}
          </p>

          {/* Quick Commands */}
          <div className="mt-6">
            <p className="font-mono text-xs text-slate-500 uppercase tracking-widest mb-2">QUICK COMMANDS</p>
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  onClick={() => handleDoctorQuery(cmd)}
                  disabled={isLoading}
                  className="bg-slate-800 border border-slate-700 text-slate-400 font-mono text-xs px-3 py-2 rounded-xl hover:border-violet-500/50 hover:text-violet-300 cursor-pointer transition-all text-center disabled:opacity-50"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          {/* Query History */}
          {queryHistory.length > 0 && (
            <div className="mt-6">
              <p className="font-mono text-xs text-slate-500 uppercase tracking-widest mb-2">QUERY HISTORY</p>
              <div className="max-h-40 overflow-y-auto space-y-0.5">
                {queryHistory.map((q, i) => (
                  <div
                    key={i}
                    onClick={() => handleDoctorQuery(q)}
                    className="font-mono text-xs text-slate-500 py-1.5 border-b border-slate-800/50 cursor-pointer hover:text-slate-400 transition-colors truncate"
                  >
                    {'> '}{q}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CENTER — AI Response */}
      <div className="lg:col-span-2">
        <div className="bg-slate-900 border border-slate-700/50 rounded-2xl p-6 min-h-[500px] flex flex-col">
          <div className="flex items-center gap-3">
            <p className="font-mono text-xs text-slate-400 uppercase tracking-widest">MEDIJARVIS RESPONSE</p>
            {isLoading && (
              <span className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
            )}
          </div>

          <div className="flex-1 mt-4 overflow-y-auto">
            {!response && !isLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center h-full py-16">
                <div className="w-16 h-16 rounded-full bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-4">
                  <Stethoscope className="text-violet-400 w-8 h-8" />
                </div>
                <p className="text-slate-600 font-mono text-sm">AWAITING QUERY...</p>
                <p className="text-slate-700 font-mono text-xs mt-2">Speak or select a quick command</p>
              </div>
            ) : (
              <AiResponseRenderer response={response} isLoading={isLoading} />
            )}
          </div>

          {response && !isLoading && (
            <div className="flex gap-2 mt-4 pt-4 border-t border-slate-800">
              <button
                onClick={() => speak(response.slice(0, 300))}
                className="bg-slate-800 border border-slate-700 text-slate-400 hover:text-sky-400 p-2 rounded-xl transition-colors"
                title="Read aloud"
              >
                <Volume2 size={16} />
              </button>
              <button
                onClick={handleCopy}
                className="bg-slate-800 border border-slate-700 text-slate-400 hover:text-emerald-400 p-2 rounded-xl transition-colors"
                title="Copy response"
              >
                {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT — Alert Center */}
      <div className="lg:col-span-1">
        <div className="bg-slate-900 border border-slate-700/50 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <p className="font-mono text-xs text-slate-400 uppercase tracking-widest">PATIENT ALERTS</p>
            <div className="relative">
              <Bell size={16} className="text-slate-400" />
              {unseenCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-rose-500 text-white font-mono text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
                  {unseenCount}
                </span>
              )}
            </div>
          </div>

          {unseenCount > 0 && (
            <button
              onClick={() => {
                markAllNotificationsSeen();
                setUnseenCount(0);
              }}
              className="mb-3 border border-rose-500/30 text-rose-400 font-mono text-xs px-3 py-1 rounded-lg hover:bg-rose-500/10 transition-colors"
            >
              MARK ALL SEEN
            </button>
          )}

          <div className="max-h-80 overflow-y-auto">
            {patient.notifications.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle className="text-emerald-400 w-10 h-10 mx-auto mb-3" />
                <p className="text-emerald-400 font-mono text-sm">ALL CLEAR</p>
                <p className="text-slate-600 font-mono text-xs mt-1">No critical alerts</p>
              </div>
            ) : (
              [...patient.notifications].reverse().map((notification) => (
                <div
                  key={notification.id}
                  className={`border-l-2 rounded-r-xl p-3 mb-2 relative
                    ${notification.seen
                      ? 'border-slate-700 bg-slate-800/30'
                      : 'border-rose-500 bg-rose-950/30'
                    }`}
                >
                  {!notification.seen && (
                    <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  )}
                  <p className="text-slate-500 font-mono text-xs">{notification.timestamp}</p>
                  <p className="text-rose-300 text-sm mt-1">{notification.message}</p>
                  <div className="mt-2">
                    <SeverityBadge score={notification.severity} />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Overall Severity */}
          <div className="mt-6 border-t border-slate-800 pt-4">
            <div className="flex justify-between font-mono text-xs mb-2">
              <span className="text-slate-500">OVERALL SEVERITY</span>
              <span className={
                patient.current_severity >= 7 ? 'text-rose-400' :
                patient.current_severity >= 4 ? 'text-amber-400' : 'text-emerald-400'
              }>
                {patient.current_severity}/10
              </span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  patient.current_severity >= 7 ? 'bg-rose-500' :
                  patient.current_severity >= 4 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${patient.current_severity * 10}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
