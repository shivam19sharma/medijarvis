'use client';

import { Mic } from 'lucide-react';

type Size = 'sm' | 'md' | 'lg';
type Color = 'sky' | 'violet' | 'rose';

interface VoiceButtonProps {
  isListening: boolean;
  onClick: () => void;
  size?: Size;
  color?: Color;
  disabled?: boolean;
}

const sizeMap: Record<Size, { btn: string; icon: number }> = {
  sm: { btn: 'w-14 h-14', icon: 18 },
  md: { btn: 'w-20 h-20', icon: 22 },
  lg: { btn: 'w-28 h-28', icon: 28 },
};

const colorMap: Record<Color, { border: string; bg: string; text: string; shadow: string; ring: string }> = {
  sky: {
    border: 'border-sky-500',
    bg: 'bg-sky-500/10',
    text: 'text-sky-400',
    shadow: 'shadow-sky-500/40',
    ring: 'border-sky-500',
  },
  violet: {
    border: 'border-violet-500',
    bg: 'bg-violet-500/10',
    text: 'text-violet-400',
    shadow: 'shadow-violet-500/40',
    ring: 'border-violet-500',
  },
  rose: {
    border: 'border-rose-500',
    bg: 'bg-rose-500/10',
    text: 'text-rose-400',
    shadow: 'shadow-rose-500/40',
    ring: 'border-rose-500',
  },
};

export default function VoiceButton({
  isListening,
  onClick,
  size = 'md',
  color = 'sky',
  disabled = false,
}: VoiceButtonProps) {
  const s = sizeMap[size];
  const c = colorMap[color];

  return (
    <div className="relative flex items-center justify-center">
      {isListening && (
        <>
          <div
            className={`absolute inset-0 rounded-full border ${c.ring}/60`}
            style={{ animation: 'pulse-ring 1.5s ease-out infinite' }}
          />
          <div
            className={`absolute inset-0 rounded-full border ${c.ring}/40`}
            style={{ animation: 'pulse-ring 1.5s ease-out 0.5s infinite' }}
          />
        </>
      )}
      <button
        onClick={onClick}
        disabled={disabled}
        className={`
          relative rounded-full border-2 flex items-center justify-center
          transition-all duration-300 cursor-pointer
          ${s.btn} ${c.border} ${c.bg} ${c.text}
          ${isListening ? `shadow-lg ${c.shadow}` : ''}
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105 active:scale-95'}
        `}
      >
        <Mic size={s.icon} />
      </button>
    </div>
  );
}
