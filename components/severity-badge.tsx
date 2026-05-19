'use client';

interface SeverityBadgeProps {
  score: number;
  showLabel?: boolean;
}

export default function SeverityBadge({ score, showLabel = true }: SeverityBadgeProps) {
  if (score === 0) return null;

  let colorClasses = '';
  let label = '';

  if (score <= 3) {
    colorClasses = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    label = 'LOW';
  } else if (score <= 6) {
    colorClasses = 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    label = 'MODERATE';
  } else {
    colorClasses = 'bg-rose-500/20 text-rose-400 border-rose-500/30';
    label = 'CRITICAL';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 border rounded-full px-2.5 py-0.5 font-mono text-xs ${colorClasses}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          score >= 7
            ? 'bg-rose-400 animate-pulse'
            : score >= 4
            ? 'bg-amber-400'
            : 'bg-emerald-400'
        }`}
      />
      {showLabel && (
        <>
          SEVERITY {score}/10 — {label}
        </>
      )}
    </span>
  );
}
