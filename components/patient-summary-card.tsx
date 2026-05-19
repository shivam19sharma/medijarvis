'use client';

import { useState } from 'react';
import {
  Heart,
  Wind,
  Activity,
  Thermometer,
  Eye,
  ShieldAlert,
  AlertTriangle,
  Pill,
} from 'lucide-react';
import type { PatientRecord } from '@/types/patient';
import MetricCard from './metric-card';
import SeverityBadge from './severity-badge';

interface PatientSummaryCardProps {
  patient: PatientRecord;
  compact?: boolean;
}

function getInitials(name?: string): string {
  if (!name) return 'PT';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function PatientSummaryCard({ patient, compact = false }: PatientSummaryCardProps) {
  const [showJson, setShowJson] = useState(false);
  const { primary, secondary, conditions } = patient;

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-violet-500/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0">
          <span className="text-violet-400 font-mono text-xs font-bold">{getInitials(secondary?.name)}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-sm text-slate-300">{secondary?.name ?? 'Unknown'}</span>
          {secondary?.age && (
            <span className="font-mono text-xs text-slate-500">{secondary.age}y</span>
          )}
          {conditions.slice(0, 3).map((c) => (
            <span key={c} className="bg-violet-500/10 border border-violet-500/20 text-violet-400 font-mono text-xs px-2 py-0.5 rounded-full">
              {c}
            </span>
          ))}
        </div>
      </div>
    );
  }

  const vitals: { key: keyof typeof primary; label: string; Icon: any; color: string }[] = [
    { key: 'pulse', label: 'PULSE', Icon: Heart, color: 'text-rose-400' },
    { key: 'SpO2', label: 'SPO2', Icon: Wind, color: 'text-sky-400' },
    { key: 'BP', label: 'BLOOD PRESSURE', Icon: Activity, color: 'text-amber-400' },
    { key: 'temperature', label: 'TEMP', Icon: Thermometer, color: 'text-orange-400' },
    { key: 'breathing', label: 'BREATHING', Icon: Wind, color: 'text-violet-400' },
    { key: 'consciousness', label: 'CONSCIOUSNESS', Icon: Eye, color: 'text-emerald-400' },
  ].filter((v) => primary[v.key] !== undefined && primary[v.key] !== null);

  return (
    <div className="bg-slate-900 border border-slate-700/50 rounded-2xl p-6 backdrop-blur-sm">
      {/* Header */}
      <div className="flex items-start gap-4 mb-6">
        <div className="w-14 h-14 rounded-full bg-violet-500/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0">
          <span className="text-violet-400 font-mono text-lg font-bold">{getInitials(secondary?.name)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-mono font-bold text-white text-lg">{secondary?.name ?? 'Unknown Patient'}</h3>
            {secondary?.age && <span className="text-slate-500 font-mono text-sm">{secondary.age}y</span>}
            {secondary?.blood_group && (
              <span className="bg-sky-500/10 border border-sky-500/20 text-sky-400 font-mono text-xs px-2 py-0.5 rounded-full">
                {secondary.blood_group}
              </span>
            )}
          </div>
          <p className="text-slate-500 font-mono text-xs mt-1">{patient.patient_id}</p>
          <div className="mt-2">
            <SeverityBadge score={patient.current_severity} />
          </div>
        </div>
      </div>

      {/* Vitals Grid */}
      {vitals.length > 0 && (
        <div className="mb-6">
          <p className="font-mono text-xs text-slate-500 uppercase tracking-widest mb-3">VITALS</p>
          <div className="grid grid-cols-3 gap-2">
            {vitals.map((v) => (
              <MetricCard
                key={v.key}
                label={v.label}
                value={primary[v.key] as any}
                Icon={v.Icon}
                iconColor={v.color}
              />
            ))}
          </div>
        </div>
      )}

      {/* Conditions */}
      {conditions.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-1 mb-2">
            <ShieldAlert size={12} className="text-violet-400" />
            <p className="font-mono text-xs text-slate-500 uppercase tracking-widest">CONDITIONS</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {conditions.map((c) => (
              <span key={c} className="bg-violet-500/10 border border-violet-500/20 text-violet-400 font-mono text-xs px-2.5 py-1 rounded-full">
                {c}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Allergies */}
      {secondary?.allergies && secondary.allergies.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-1 mb-2">
            <AlertTriangle size={12} className="text-rose-400" />
            <p className="font-mono text-xs text-slate-500 uppercase tracking-widest">⚠ ALLERGIES</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {secondary.allergies.map((a) => (
              <span key={a} className="bg-rose-500/10 border border-rose-500/20 text-rose-400 font-mono text-xs px-2.5 py-1 rounded-full">
                {a}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Medications */}
      {secondary?.current_medications && secondary.current_medications.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center gap-1 mb-2">
            <Pill size={12} className="text-emerald-400" />
            <p className="font-mono text-xs text-slate-500 uppercase tracking-widest">MEDICATIONS</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {secondary.current_medications.map((m) => (
              <span key={m} className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-xs px-2.5 py-1 rounded-full">
                {m}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* View Full Record */}
      <button
        onClick={() => setShowJson(true)}
        className="w-full font-mono text-xs text-sky-400 border border-sky-500/30 rounded-xl py-2 hover:bg-sky-500/5 transition-colors"
      >
        VIEW FULL RECORD
      </button>

      {/* Modal */}
      {showJson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          onClick={() => setShowJson(false)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-mono text-sm text-sky-400 uppercase tracking-widest">FULL PATIENT RECORD</h3>
              <button onClick={() => setShowJson(false)} className="text-slate-500 hover:text-white font-mono text-xs">
                CLOSE ✕
              </button>
            </div>
            <pre className="bg-slate-950 font-mono text-xs text-slate-300 p-4 rounded-xl overflow-auto">
              {JSON.stringify(patient, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
