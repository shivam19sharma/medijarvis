'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ParticleBackground } from '@/components/ParticleBackground';
import { Brain, Users, Zap, Clock, ArrowRight, Shield, Mic, FileSearch } from 'lucide-react';

function useCountUp(target: number, duration = 2000, isVisible = true) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!isVisible) return;
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * target));
      if (progress >= 1) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration, isVisible]);
  return count;
}

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.15, duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] } }),
};

const PANELS = [
  {
    href: '/intake',
    label: 'INTAKE TERMINAL',
    icon: FileSearch,
    color: 'sky',
    description: 'AI-powered form OCR & voice intake for rapid patient data acquisition',
    glow: 'shadow-[0_0_30px_rgba(56,189,248,0.15)]',
    border: 'border-sky-500/30 hover:border-sky-500/60',
    accent: 'text-sky-400',
    bg: 'bg-sky-500/5 hover:bg-sky-500/10',
  },
  {
    href: '/doctor',
    label: 'DOCTOR COMMAND',
    icon: Brain,
    color: 'violet',
    description: 'Voice-driven AI clinical assistant with full patient context and treatment planning',
    glow: 'shadow-[0_0_30px_rgba(139,92,246,0.15)]',
    border: 'border-violet-500/30 hover:border-violet-500/60',
    accent: 'text-violet-400',
    bg: 'bg-violet-500/5 hover:bg-violet-500/10',
  },
  {
    href: '/patient',
    label: 'PATIENT COMPANION',
    icon: Mic,
    color: 'emerald',
    description: 'Empathetic multilingual AI health companion with severity monitoring',
    glow: 'shadow-[0_0_30px_rgba(52,211,153,0.15)]',
    border: 'border-emerald-500/30 hover:border-emerald-500/60',
    accent: 'text-emerald-400',
    bg: 'bg-emerald-500/5 hover:bg-emerald-500/10',
  },
];

export default function HomePage() {
  const [visible, setVisible] = useState(false);
  useEffect(() => { setVisible(true); }, []);

  const patients = useCountUp(1284, 2200, visible);
  const responses = useCountUp(9472, 2500, visible);
  const avgTime = useCountUp(420, 1800, visible);

  const STATS = [
    { label: 'Patients Monitored', value: patients.toLocaleString(), unit: '', icon: Users, color: 'text-sky-400' },
    { label: 'AI Responses Today', value: responses.toLocaleString(), unit: '', icon: Brain, color: 'text-violet-400' },
    { label: 'Avg Response Time', value: avgTime, unit: 'ms', icon: Clock, color: 'text-emerald-400' },
  ];

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center overflow-hidden px-6 py-16">
      <ParticleBackground />

      {/* Hero */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-4xl mx-auto gap-6">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/30 font-mono text-xs text-sky-400"
        >
          <Shield className="w-3 h-3" />
          AI-POWERED CLINICAL INTELLIGENCE SYSTEM v2.4
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="font-mono font-bold text-6xl md:text-8xl tracking-[0.15em] bg-gradient-to-r from-sky-400 via-cyan-300 to-violet-500 bg-clip-text text-transparent"
          style={{ textShadow: 'none' }}
        >
          MEDIJARVIS
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="text-slate-400 text-lg md:text-xl max-w-xl"
        >
          AI-Powered Clinical Intelligence System for emergency and clinical use —{' '}
          <span className="text-sky-400">real-time diagnostics</span>, voice commands, and multilingual patient care.
        </motion.p>

        {/* EKG line SVG */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="w-64 h-8"
        >
          <svg viewBox="0 0 256 32" className="w-full h-full">
            <polyline
              points="0,16 30,16 45,4 55,28 65,4 75,28 85,16 130,16 140,8 150,24 160,8 170,24 180,16 256,16"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="animate-ekg"
              style={{ strokeDasharray: 600, strokeDashoffset: 600 }}
            />
          </svg>
        </motion.div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full mt-4">
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              custom={i}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="hud-panel p-6 flex flex-col items-center gap-2 hover:border-slate-600 transition-all duration-300"
            >
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
              <span className={`font-mono text-3xl font-bold ${stat.color}`}>
                {stat.value}{stat.unit}
              </span>
              <span className="text-slate-400 text-sm font-mono tracking-wider">{stat.label}</span>
            </motion.div>
          ))}
        </div>

        {/* CTA Panel Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full mt-4">
          {PANELS.map((panel, i) => (
            <motion.div
              key={panel.href}
              custom={i + 3}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
            >
              <Link href={panel.href} className="block group">
                <div className={`relative rounded-2xl border p-6 transition-all duration-300 cursor-pointer ${panel.border} ${panel.bg} ${panel.glow}`}>
                  <div className="flex flex-col items-start gap-3">
                    <div className="flex items-center gap-2">
                      <panel.icon className={`w-5 h-5 ${panel.accent}`} />
                      <span className={`font-mono text-xs font-bold tracking-widest ${panel.accent}`}>
                        {panel.label}
                      </span>
                    </div>
                    <p className="text-slate-400 text-sm text-left">{panel.description}</p>
                    <div className={`flex items-center gap-1 ${panel.accent} font-mono text-xs font-medium group-hover:gap-2 transition-all`}>
                      ENTER <ArrowRight className="w-3 h-3" />
                    </div>
                  </div>
                  {/* Corner decoration */}
                  <div className={`absolute top-3 right-3 w-2 h-2 rounded-full ${panel.accent.replace('text', 'bg')} opacity-60 animate-pulse`} />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Powered by */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="flex items-center gap-4 mt-4 font-mono text-xs text-slate-600"
        >
          <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-amber-500" /> Gemini 1.5 Flash</span>
          <span>·</span>
          <span>Google Cloud Vision</span>
          <span>·</span>
          <span>Web Speech API</span>
          <span>·</span>
          <span>Next.js 14</span>
        </motion.div>
      </div>
    </div>
  );
}
