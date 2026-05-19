'use client';

import { useState, useEffect } from 'react';
import { Search, X, User, Plus } from 'lucide-react';
import { loadCsvPatients, searchPatients, CsvPatient } from '@/lib/csv-store';
import { replacePatient, newAdmission } from '@/lib/patient-store';
import type { PatientRecord } from '@/types/patient';

interface PatientSearchProps {
  showNewAdmission?: boolean;
}

export default function PatientSearch({ showNewAdmission = false }: PatientSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CsvPatient[]>([]);
  const [allPatients, setAllPatients] = useState<CsvPatient[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<CsvPatient | null>(null);
  const [toast, setToast] = useState('');
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    loadCsvPatients().then((p) => {
      setAllPatients(p);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    setResults(searchPatients(allPatients, query));
  }, [query, allPatients]);

  const handleSelect = (p: CsvPatient) => {
    setSelected(p);
    setIsNew(false);
    setQuery('');
    setResults([]);
    const record: PatientRecord = {
      patient_id: `PT-${p.id}`,
      created_at: new Date().toISOString(),
      primary: {
        pulse: p.heartRate,
        BP: `${p.systolicBP}/${p.diastolicBP}`,
        temperature: `${p.temperature}°C`,
        SpO2: 0,
        breathing: '',
        consciousness: '',
      },
      secondary: {
        name: p.name,
        age: p.age,
        sex: p.sex,
        blood_group: '',
        weight: '',
        allergies: [],
        current_medications: [],
        emergency_contact: '',
      },
      conditions: [p.diagnosis, p.comorbidity].filter(Boolean) as string[],
      history: {
        past_illnesses: '',
        surgeries: '',
        family_history: '',
        treatment: p.treatment,
        icd10: p.icd10,
        outcome: p.outcome,
        visitDate: p.visitDate,
        glucose: p.glucose,
        cholesterol: p.cholesterol,
        relapseRisk: p.relapseRisk,
      },
      symptoms_log: [],
      notifications: [],
      current_severity: 0,
    };
    replacePatient(record);
    setToast(`Loaded patient PT-${p.id}`);
    setTimeout(() => setToast(''), 3000);
  };

  const handleNewAdmission = () => {
    setSelected(null);
    setIsNew(true);
    setQuery('');
    setResults([]);
    newAdmission();
    setToast('New admission started — all fields cleared');
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <div className="relative mb-6">
      <div className="flex items-center justify-between mb-2">
        <p className="font-mono text-xs text-slate-400 uppercase tracking-widest">
          PATIENT SEARCH — {loaded ? `${allPatients.length.toLocaleString()} records` : 'Loading...'}
        </p>
        {showNewAdmission && (
          <button
            onClick={handleNewAdmission}
            className="flex items-center gap-1.5 font-mono text-xs text-emerald-400 border border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10 rounded-lg px-3 py-1.5 transition-colors"
          >
            <Plus size={12} />
            NEW ADMISSION
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 bg-slate-900 border border-slate-700/50 rounded-xl px-4 py-2.5">
        <Search size={14} className="text-slate-500 flex-shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by Patient ID or Diagnosis..."
          className="flex-1 bg-transparent font-mono text-sm text-slate-200 placeholder:text-slate-600 outline-none"
        />
        {query && (
          <button onClick={() => { setQuery(''); setResults([]); }}>
            <X size={14} className="text-slate-500 hover:text-white" />
          </button>
        )}
      </div>

      {results.length > 0 && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-slate-900 border border-slate-700 rounded-xl overflow-hidden shadow-2xl shadow-black/50 max-h-80 overflow-y-auto">
          {results.map((p) => (
            <div
              key={p.id}
              onClick={() => handleSelect(p)}
              className="flex items-center gap-3 px-4 py-3 hover:bg-slate-800 cursor-pointer border-b border-slate-800/50 last:border-0 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-sky-500/10 border border-sky-500/20 flex items-center justify-center flex-shrink-0">
                <User size={12} className="text-sky-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-sky-400">PT-{p.id}</span>
                  <span className="text-slate-300 text-sm truncate font-medium">{p.name}</span>
                </div>
                <div className="flex gap-2 mt-0.5">
                  <span className="font-mono text-xs text-slate-500">{p.sex} · {p.age}y</span>
                  <span className="font-mono text-xs text-slate-600 truncate">{p.diagnosis}</span>
                  <span className={`font-mono text-xs flex-shrink-0 ${
                    p.outcome === 'Worsened' ? 'text-rose-400' :
                    p.outcome === 'Improved' ? 'text-emerald-400' : 'text-amber-400'
                  }`}>{p.outcome}</span>
                </div>
              </div>
              <span className="font-mono text-xs text-slate-600">{p.visitDate}</span>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="mt-2 bg-sky-500/5 border border-sky-500/20 rounded-xl px-4 py-2 flex items-center justify-between">
          <span className="font-mono text-xs text-sky-400">
            ✓ Loaded: PT-{selected.id} — {selected.name} · {selected.age}y {selected.sex}
          </span>
          <button onClick={() => setSelected(null)}>
            <X size={12} className="text-slate-500" />
          </button>
        </div>
      )}

      {isNew && (
        <div className="mt-2 bg-emerald-500/5 border border-emerald-500/20 rounded-xl px-4 py-2 flex items-center justify-between">
          <span className="font-mono text-xs text-emerald-400">
            ✚ New admission — speak or type to fill in patient details
          </span>
          <button onClick={() => setIsNew(false)}>
            <X size={12} className="text-slate-500" />
          </button>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-950/90 border border-emerald-500/40 text-emerald-400 font-mono text-sm px-5 py-3 rounded-xl">
          ✓ {toast}
        </div>
      )}
    </div>
  );
}