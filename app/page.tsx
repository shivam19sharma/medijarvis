'use client';

import { useRouter } from 'next/navigation';
import { ScanLine, Stethoscope, HeartPulse, Activity, Zap, Brain } from 'lucide-react';
import EkgLine from '@/components/ekg-line';
import MetricCard from '@/components/metric-card';

export default function HomePage() {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-24">
      {/* Hero */}
      <div className="text-center">
        <div className="inline-block bg-sky-500/10 border border-sky-500/30 text-sky-400 font-mono text-xs px-3 py-1 rounded-full mb-6">
          ● CLINICAL AI SYSTEM v2.5 — ONLINE
        </div>

        <h1
          className="text-7xl font-mono font-bold tracking-widest mb-4"
          style={{
            background: 'linear-gradient(90deg, #38bdf8, #a78bfa, #38bdf8)',
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            animation: 'shimmer-text 3s linear infinite',
          }}
        >
          MEDIJARVIS
        </h1>

        <div className="flex justify-center my-4">
          <EkgLine width={220} height={44} />
        </div>

        <p className="text-slate-400 text-xl tracking-widest mt-4">AI-Powered Clinical Intelligence System</p>
        <p className="text-slate-600 text-sm mt-2 font-mono">Voice · Vision · Multilingual · Real-time Alerts</p>
      </div>

      {/* Stats */}
      <div className="mt-16 grid grid-cols-3 gap-4 max-w-2xl w-full">
        <MetricCard label="Patients Monitored" value={1247} Icon={Activity} iconColor="text-sky-400" trend="up" />
        <MetricCard label="AI Queries Today" value={3891} Icon={Brain} iconColor="text-violet-400" trend="up" />
        <MetricCard label="Avg Response" value="0.8" unit="sec" Icon={Zap} iconColor="text-emerald-400" trend="stable" />
      </div>

      {/* Panel Cards */}
      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl w-full">
        {/* INTAKE */}
        <div
          onClick={() => router.push('/intake')}
          className="group cursor-pointer bg-slate-900 border border-slate-700/50 rounded-2xl p-8 hover:border-sky-500/40 hover:shadow-lg hover:shadow-sky-500/10 transition-all duration-500"
        >
          <div className="bg-sky-500/10 rounded-xl w-14 h-14 flex items-center justify-center mb-6">
            <ScanLine className="text-sky-400" size={28} />
          </div>
          <h2 className="font-mono text-sky-400 text-lg tracking-widest">INTAKE TERMINAL</h2>
          <p className="text-slate-400 text-sm mt-2">
            Capture patient data via AI image scanning or voice recognition
          </p>
          <div className="flex gap-2 mt-4">
            <span className="bg-sky-500/10 border border-sky-500/20 text-sky-400 font-mono text-xs px-2 py-0.5 rounded-full">OCR</span>
            <span className="bg-sky-500/10 border border-sky-500/20 text-sky-400 font-mono text-xs px-2 py-0.5 rounded-full">VOICE</span>
          </div>
          <p className="text-sky-400 font-mono text-sm mt-6">
            <span className="group-hover:translate-x-1 transition-transform inline-block">Open Terminal →</span>
          </p>
        </div>

        {/* DOCTOR */}
        <div
          onClick={() => router.push('/doctor')}
          className="group cursor-pointer bg-slate-900 border border-slate-700/50 rounded-2xl p-8 hover:border-violet-500/40 hover:shadow-lg hover:shadow-violet-500/10 transition-all duration-500"
        >
          <div className="bg-violet-500/10 rounded-xl w-14 h-14 flex items-center justify-center mb-6">
            <Stethoscope className="text-violet-400" size={28} />
          </div>
          <h2 className="font-mono text-violet-400 text-lg tracking-widest">DOCTOR COMMAND</h2>
          <p className="text-slate-400 text-sm mt-2">
            Voice-driven clinical queries, AI treatment suggestions, and alert management
          </p>
          <div className="flex gap-2 mt-4">
            <span className="bg-violet-500/10 border border-violet-500/20 text-violet-400 font-mono text-xs px-2 py-0.5 rounded-full">AI POWERED</span>
            <span className="bg-violet-500/10 border border-violet-500/20 text-violet-400 font-mono text-xs px-2 py-0.5 rounded-full">VOICE</span>
          </div>
          <p className="text-violet-400 font-mono text-sm mt-6">
            <span className="group-hover:translate-x-1 transition-transform inline-block">Open Command →</span>
          </p>
        </div>

        {/* PATIENT */}
        <div
          onClick={() => router.push('/patient')}
          className="group cursor-pointer bg-slate-900 border border-slate-700/50 rounded-2xl p-8 hover:border-rose-500/40 hover:shadow-lg hover:shadow-rose-500/10 transition-all duration-500"
        >
          <div className="bg-rose-500/10 rounded-xl w-14 h-14 flex items-center justify-center mb-6">
            <HeartPulse className="text-rose-400" size={28} />
          </div>
          <h2 className="font-mono text-rose-400 text-lg tracking-widest">PATIENT COMPANION</h2>
          <p className="text-slate-400 text-sm mt-2">
            Multilingual patient chatbot with severity scoring and real-time doctor alerts
          </p>
          <div className="flex gap-2 mt-4">
            <span className="bg-rose-500/10 border border-rose-500/20 text-rose-400 font-mono text-xs px-2 py-0.5 rounded-full">MULTILINGUAL</span>
            <span className="bg-rose-500/10 border border-rose-500/20 text-rose-400 font-mono text-xs px-2 py-0.5 rounded-full">VOICE</span>
          </div>
          <p className="text-rose-400 font-mono text-sm mt-6">
            <span className="group-hover:translate-x-1 transition-transform inline-block">Open Companion →</span>
          </p>
        </div>
      </div>
    </div>
  );
}
