'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Pill,
  XCircle,
  AlertOctagon,
  UserCheck,
} from 'lucide-react';

interface AiResponseRendererProps {
  response: string;
  isLoading?: boolean;
}

const STRUCTURED_SECTIONS = [
  { key: 'IMMEDIATE ACTIONS:', icon: AlertTriangle, color: 'text-rose-400', bg: 'bg-rose-500/5 border-rose-500/20', numbered: true },
  { key: 'MEDICATIONS TO CONSIDER:', icon: Pill, color: 'text-emerald-400', bg: 'bg-emerald-500/5 border-emerald-500/20', numbered: false },
  { key: 'CONTRAINDICATED:', icon: XCircle, color: 'text-rose-400', bg: 'bg-rose-500/5 border-rose-500/20', numbered: false, strikethrough: true },
  { key: 'RISK FLAGS:', icon: AlertOctagon, color: 'text-amber-400', bg: 'bg-amber-500/5 border-amber-500/20', numbered: false },
  { key: 'SPECIALIST REFERRAL:', icon: UserCheck, color: 'text-violet-400', bg: 'bg-violet-500/5 border-violet-500/20', numbered: false },
];

function isStructured(response: string): boolean {
  return STRUCTURED_SECTIONS.some((s) => response.includes(s.key));
}

function parseSection(text: string, key: string): string[] {
  const idx = text.indexOf(key);
  if (idx === -1) return [];
  const afterKey = text.slice(idx + key.length);
  const nextSection = STRUCTURED_SECTIONS.find(
    (s) => s.key !== key && afterKey.includes(s.key)
  );
  const sectionText = nextSection
    ? afterKey.slice(0, afterKey.indexOf(nextSection.key))
    : afterKey;

  return sectionText
    .split('\n')
    .map((line) => line.replace(/^[\d\.\-\*\s]+/, '').trim())
    .filter((line) => line.length > 0);
}

function getFooter(response: string): string | null {
  const lines = response.split('\n');
  const footerLine = lines.find((l) => l.includes('AI-assisted'));
  return footerLine?.trim() ?? null;
}

function StructuredResponse({ response }: { response: string }) {
  const footer = getFooter(response);

  return (
    <div className="space-y-4">
      {STRUCTURED_SECTIONS.map(({ key, icon: Icon, color, bg, numbered, strikethrough }) => {
        const items = parseSection(response, key);
        if (items.length === 0) return null;
        return (
          <div key={key} className={`border rounded-xl p-4 ${bg}`}>
            <div className={`flex items-center gap-2 mb-3 ${color}`}>
              <Icon size={14} />
              <span className="font-mono text-xs uppercase tracking-widest">{key.replace(':', '')}</span>
            </div>
            <ul className="space-y-1.5">
              {items.map((item, i) => (
                <li key={i} className="flex gap-2 text-sm text-slate-300">
                  <span className={`font-mono text-xs mt-0.5 ${color} flex-shrink-0`}>
                    {numbered ? `${i + 1}.` : '—'}
                  </span>
                  <span className={strikethrough ? 'line-through text-slate-500' : ''}>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {footer && (
        <p className="text-slate-500 text-xs italic font-mono mt-2">{footer}</p>
      )}
    </div>
  );
}

function TypewriterText({ text }: { text: string }) {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    setDisplayed('');
    if (!text) return;

    let i = 0;
    const interval = setInterval(() => {
      if (i < text.length) {
        setDisplayed(text.slice(0, i + 1));
        i++;
      } else {
        clearInterval(interval);
      }
    }, 18);

    return () => clearInterval(interval);
  }, [text]);

  return (
    <p className="text-slate-300 text-sm leading-relaxed font-sans whitespace-pre-wrap">
      {displayed}
      <span
        className="inline-block w-0.5 h-4 bg-violet-400 ml-0.5 align-middle"
        style={{ animation: displayed.length < text.length ? 'blink-cursor 700ms step-end infinite' : 'none' }}
      />
    </p>
  );
}

export default function AiResponseRenderer({ response, isLoading = false }: AiResponseRendererProps) {
  if (isLoading) {
    return (
      <div className="flex gap-1.5 items-center py-4">
        {[0, 0.15, 0.3].map((delay, i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-violet-500"
            style={{
              animation: 'waveform-bar 1s ease-in-out infinite',
              animationDelay: `${delay}s`,
            }}
          />
        ))}
      </div>
    );
  }

  if (!response) return null;

  if (isStructured(response)) {
    return <StructuredResponse response={response} />;
  }

  return <TypewriterText text={response} />;
}
