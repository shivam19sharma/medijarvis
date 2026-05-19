'use client';
import PatientSearch from '@/components/patient-search';
import { useRef, useState, useEffect } from 'react';
import { ScanLine } from 'lucide-react';
import { callGeminiWithImage, callGemini, parseJSON } from '@/lib/gemini';
import { mergePatientData, resetToDemo } from '@/lib/patient-store';
import { usePatient } from '@/hooks/usePatient';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import PatientSummaryCard from '@/components/patient-summary-card';
import VoiceButton from '@/components/voice-button';
import type { PatientRecord } from '@/types/patient';

const LANGUAGES = [
  { code: 'en-US', label: 'English' },
  { code: 'hi-IN', label: 'हिंदी' },
  { code: 'ta-IN', label: 'தமிழ்' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
];

function calcCompleteness(patient: PatientRecord): number {
  const fields = [
    patient.primary?.pulse,
    patient.primary?.SpO2,
    patient.primary?.BP,
    patient.primary?.temperature,
    patient.primary?.breathing,
    patient.primary?.consciousness,
    patient.secondary?.name,
    patient.secondary?.age,
    patient.secondary?.blood_group,
    patient.secondary?.weight,
    patient.secondary?.allergies?.length,
    patient.secondary?.current_medications?.length,
    patient.conditions?.length,
  ];
  const filled = fields.filter((f) => !!f).length;
  return Math.round((filled / fields.length) * 100);
}

export default function IntakePage() {
  const { patient } = usePatient();
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentLang, setCurrentLang] = useState('en-US');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { transcript, isListening, startListening, stopListening, resetTranscript } = useSpeechRecognition(currentLang);
  const { speak } = useSpeechSynthesis();

  const completeness = calcCompleteness(patient);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const handleOCR = async (file: File) => {
    setIsScanning(true);
    try {
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(file);
      });

      const ocrPrompt = `Look carefully at this hospital admission form image. It may be handwritten, printed, or a mix of both. Extract ALL visible information and return ONLY a raw JSON object (absolutely no markdown, no backticks, no explanation) with:
{
  "primary": {
    "pulse": <number or null>,
    "breathing": "<string or null>",
    "SpO2": <number or null>,
    "BP": "<string or null>",
    "temperature": "<string or null>",
    "consciousness": "<string or null>"
  },
  "secondary": {
    "name": "<string or null>",
    "age": <number or null>,
    "blood_group": "<string or null>",
    "weight": "<string or null>",
    "allergies": ["<string>"],
    "current_medications": ["<string>"],
    "emergency_contact": "<string or null>"
  },
  "conditions": ["<ALL conditions mentioned — PCOS, PCOD, Lupus, Pregnancy with trimester if stated, diabetes, hypertension, thyroid, anemia, cardiac, renal, autoimmune, or any other condition explicitly visible>"],
  "history": {
    "past_illnesses": "<string or null>",
    "surgeries": "<string or null>",
    "family_history": "<string or null>"
  }
}
Omit null fields. If you cannot read the form clearly, extract what you can.`;

      const result = await callGeminiWithImage(base64, file.type, ocrPrompt);
      const parsed = parseJSON<Partial<PatientRecord>>(result);
      if (parsed) {
        mergePatientData(parsed);
        showToast('success', 'Patient record updated from image');
      } else {
        showToast('error', 'Could not parse form data. Try a clearer image.');
      }
    } catch (err: any) {
      showToast('error', err.message ?? 'OCR failed');
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleOCR(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) handleOCR(file);
  };

  // Process transcript when listening stops
  useEffect(() => {
    if (!isListening && transcript && !isProcessing) {
      handleVoiceIntake(transcript);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening]);

  const handleVoiceIntake = async (text: string) => {
    if (!text.trim()) return;
    setIsProcessing(true);
    try {
      const voicePrompt = `You are a medical data extraction engine. A nurse or paramedic just spoke a full patient intake report in a single recording.

Extract EVERY piece of information from the ENTIRE spoken statement in one pass and return it all as one JSON object.

Return ONLY raw JSON - no markdown, no backticks, no explanation:
{
  "primary": {
    "pulse": 0,
    "SpO2": 0,
    "BP": "",
    "temperature": "",
    "breathing": "",
    "consciousness": ""
  },
  "secondary": {
    "name": "",
    "age": 0,
    "sex": "",
    "blood_group": "",
    "weight": "",
    "allergies": [],
    "current_medications": [],
    "emergency_contact": ""
  },
  "conditions": [],
  "history": {
    "past_illnesses": "",
    "surgeries": "",
    "family_history": ""
  }
}

RULES:
- Only include fields explicitly mentioned in speech. Omit absent fields entirely.
- Always use arrays for allergies, current_medications, conditions.
- Convert spoken numbers: "one-forty over ninety" becomes "140/90", "thirty-eight point five" becomes "38.5 degrees C".
- Extract ALL data mentioned - do not stop after the first vital found. Process the complete statement.
- conditions must capture ALL diseases, diagnoses, comorbidities mentioned.

Spoken intake: "${text}"`;

      const result = await callGemini(voicePrompt, '', 0.1);
      const parsed = parseJSON<Partial<PatientRecord>>(result);
      if (parsed) {
        mergePatientData(parsed);
        speak('Intake recorded. Patient record updated.', currentLang);
        showToast('success', 'Voice intake recorded — all vitals captured');
        resetTranscript();
      } else {
        showToast('error', 'Could not parse spoken data');
      }
    } catch (err: any) {
      showToast('error', err.message ?? 'Voice intake failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 p-8 max-w-screen-2xl mx-auto">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 font-mono text-sm px-5 py-3 rounded-xl border backdrop-blur-sm
          ${toast.type === 'success'
            ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-400'
            : 'bg-rose-950/80 border-rose-500/40 text-rose-400'
          }`}>
          {toast.type === 'success' ? '✓ ' : '✗ '}{toast.msg}
        </div>
      )}

      {/* LEFT COLUMN */}
      <div className="lg:col-span-3">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-mono font-bold text-sky-400 tracking-widest uppercase">
              INTAKE TERMINAL
            </h1>
            <span className="w-2 h-5 bg-sky-400" style={{ animation: 'blink-cursor 700ms step-end infinite' }} />
          </div>
          <p className="text-slate-500 font-mono text-sm">Primary data acquisition module</p>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between font-mono text-xs text-slate-500 mb-2">
            <span>INTAKE COMPLETENESS</span>
            <span>{completeness}%</span>
          </div>
          <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-400 rounded-full transition-all duration-500"
              style={{ width: `${completeness}%` }}
            />
          </div>
        </div>

        {/* OCR Section */}
        <PatientSearch showNewAdmission />
        <p className="font-mono text-xs text-slate-400 uppercase tracking-widest mb-3">DOCUMENT SCANNER</p>
        <div
          onClick={() => !isScanning && fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-14 text-center cursor-pointer transition-all duration-300 group
            ${isScanning
              ? 'border-sky-500 bg-sky-500/5'
              : 'border-slate-700 hover:border-sky-500/60 hover:bg-sky-500/5 bg-slate-900/50'
            }`}
        >
          {isScanning ? (
            <div className="relative overflow-hidden py-4">
              <div className="text-sky-400 font-mono text-sm animate-pulse">ANALYZING IMAGE...</div>
              <div className="text-slate-500 font-mono text-xs mt-2">Gemini Vision AI processing...</div>
              <div
                className="absolute left-0 right-0 h-0.5 bg-sky-400/60"
                style={{ animation: 'scan-across 1.5s linear infinite', top: 0 }}
              />
            </div>
          ) : (
            <>
              <ScanLine className="text-sky-400 w-12 h-12 mx-auto mb-4 group-hover:scale-110 transition-transform duration-300" />
              <p className="text-slate-300 font-mono font-medium">DROP ADMISSION FORM IMAGE</p>
              <p className="text-slate-500 text-sm mt-2">JPG · PNG · HEIC · Handwritten forms</p>
              <p className="text-slate-600 text-xs mt-3 font-mono">Powered by Gemini Vision AI</p>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {/* Voice Intake Section */}
        <p className="font-mono text-xs text-slate-400 uppercase tracking-widest mt-10 mb-3">VOICE ACQUISITION</p>

        {/* Language Selector */}
        <div className="mb-4">
          <select
            value={currentLang}
            onChange={(e) => setCurrentLang(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-300 font-mono text-sm rounded-xl px-4 py-2 outline-none focus:border-sky-500/50"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col items-center">
          <VoiceButton
            size="lg"
            color="sky"
            isListening={isListening}
            onClick={isListening ? stopListening : startListening}
          />
          <p className="font-mono text-sm text-slate-400 mt-3 text-center">
            {isListening ? (
              <span className="text-sky-400 animate-pulse">● LISTENING...</span>
            ) : isProcessing ? (
              <span className="text-violet-400">PROCESSING...</span>
            ) : (
              'TAP TO SPEAK'
            )}
          </p>
        </div>

        {transcript && (
          <div className="mt-4 bg-slate-950 border border-slate-800 rounded-xl p-4">
            <span className="text-sky-400 font-mono text-sm">{'> '}</span>
            <span className="text-slate-300 font-mono text-sm">{transcript}</span>
          </div>
        )}

        <p className="text-slate-600 font-mono text-xs mt-3 text-center">
          Speak all vitals at once — e.g. "Patient Priya, 34 years, female, pulse 88, BP 140 over 90, SpO2 97, temperature 38.2, breathing labored, has lupus and anemia, allergic to penicillin, on hydroxychloroquine 200mg"
        </p>
      </div>

      {/* RIGHT COLUMN */}
      <div className="lg:col-span-2">
        <div className="sticky top-24">
          <h2 className="font-mono text-xs text-slate-400 uppercase tracking-widest mb-4">
            LIVE PATIENT RECORD
          </h2>
          <PatientSummaryCard patient={patient} />
          <button
            onClick={resetToDemo}
            className="mt-4 w-full font-mono text-xs text-slate-600 hover:text-slate-400 border border-slate-800 rounded-xl py-2 transition-colors"
          >
            RESET TO DEMO PATIENT
          </button>
        </div>
      </div>
    </div>
  );
}
