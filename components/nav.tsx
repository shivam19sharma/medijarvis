'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import { usePatient } from '@/hooks/usePatient';
import { getUnseenCount } from '@/lib/patient-store';
import EkgLine from './ekg-line';
import { useEffect, useState } from 'react';

const routes = [
  { path: '/', label: 'HOME' },
  { path: '/intake', label: 'INTAKE' },
  { path: '/doctor', label: 'DOCTOR' },
  { path: '/patient', label: 'PATIENT' },
];

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { patient } = usePatient();

  const [mounted, setMounted] = useState(false);
  const [unseenCount, setUnseenCount] = useState(0);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Load unseen notifications only on client
  useEffect(() => {
    if (!mounted) return;

    setUnseenCount(getUnseenCount());

    const handler = () => {
      setUnseenCount(getUnseenCount());
    };

    window.addEventListener('patient-updated', handler);

    return () => {
      window.removeEventListener('patient-updated', handler);
    };
  }, [mounted]);

  // Prevent SSR/client mismatch
  if (!mounted) return null;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 h-16">
      <div className="max-w-screen-2xl mx-auto px-6 h-full flex items-center gap-6">
        {/* Logo */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <EkgLine width={120} height={32} />

          <span className="font-mono font-bold text-xl tracking-widest">
            <span className="text-sky-400">MEDI</span>
            <span className="text-violet-400">JARVIS</span>
          </span>
        </div>

        {/* Nav Links */}
        <div className="flex items-center gap-1 mx-auto">
          {routes.map((route) => {
            const isActive = pathname === route.path;

            return (
              <button
                key={route.path}
                onClick={() => router.push(route.path)}
                className={
                  isActive
                    ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30 rounded-full px-4 py-1.5 font-mono text-sm'
                    : 'text-slate-500 hover:text-slate-300 px-4 py-1.5 font-mono text-sm transition-colors'
                }
              >
                {route.label}
              </button>
            );
          })}
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-4 flex-shrink-0">
          {patient?.secondary?.name && (
            <span className="font-mono text-xs text-slate-400 hidden sm:block">
              PT: {patient.secondary.name}
            </span>
          )}

          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />

            <span className="font-mono text-xs text-emerald-400 hidden sm:block">
              SYSTEM ONLINE
            </span>
          </div>

          <button
            onClick={() => router.push('/doctor')}
            className="relative text-slate-400 hover:text-white transition-colors"
          >
            <Bell size={18} />

            {unseenCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-rose-500 text-white font-mono text-[10px] rounded-full w-4 h-4 flex items-center justify-center leading-none">
                {unseenCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </nav>
  );
}