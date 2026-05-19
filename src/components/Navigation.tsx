'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, ChevronDown } from 'lucide-react';
import { usePatient } from '@/hooks/usePatient';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/', label: 'HOME' },
  { href: '/intake', label: 'INTAKE' },
  { href: '/doctor', label: 'DOCTOR' },
  { href: '/patient', label: 'PATIENT' },
];

export function Navigation() {
  const pathname = usePathname();
  const { patient } = usePatient();

  return (
    <nav className="relative z-50 w-full border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md scanline-overlay">
      {/* Glow line at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-sky-500/50 to-transparent" />

      <div className="max-w-screen-xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group flex-shrink-0">
          <div className="relative">
            <Activity
              className="w-7 h-7 text-sky-400 group-hover:text-sky-300 transition-colors"
              strokeWidth={2}
            />
            <div className="absolute inset-0 animate-ping opacity-20">
              <Activity className="w-7 h-7 text-sky-400" strokeWidth={2} />
            </div>
          </div>
          <span className="font-mono font-bold text-lg text-sky-400 tracking-widest group-hover:glow-cyan transition-all">
            MEDI<span className="text-violet-400">JARVIS</span>
          </span>
        </Link>

        {/* Nav Links */}
        <div className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map(link => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'px-4 py-1.5 rounded-full font-mono text-xs font-medium tracking-widest transition-all duration-200',
                  isActive
                    ? 'bg-sky-500/15 text-sky-400 border border-sky-500/40 shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right: Patient + Status */}
        <div className="flex items-center gap-4">
          {/* Patient selector */}
          <button
            className="relative flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/60 border border-slate-700/60 hover:border-slate-600 transition-all font-mono text-xs text-slate-300"
          >
            <span className="text-sky-400">{patient.patient_id}</span>
            <span className="text-slate-500">|</span>
            <span className="truncate max-w-[80px]">{patient.secondary.name || 'Unknown'}</span>
            <ChevronDown className="w-3 h-3 text-slate-500" />
          </button>

          {/* System Online indicator */}
          <div className="hidden sm:flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <span className="font-mono text-[10px] text-emerald-400 tracking-widest">SYSTEM ONLINE</span>
          </div>
        </div>
      </div>
    </nav>
  );
}
