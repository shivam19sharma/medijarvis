'use client';

import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  Icon: LucideIcon;
  iconColor?: string;
  trend?: 'up' | 'down' | 'stable';
}

export default function MetricCard({ label, value, unit, Icon, iconColor = 'text-sky-400', trend }: MetricCardProps) {
  return (
    <div className="bg-slate-900 border border-slate-700/50 rounded-xl p-4 relative">
      <div className="absolute top-3 right-3">
        <Icon size={20} className={iconColor} />
      </div>
      <div className="mt-2">
        <div className="flex items-baseline gap-1">
          <span className="font-mono text-2xl font-bold text-white">{value}</span>
          {unit && <span className="text-slate-500 text-sm ml-1 font-mono">{unit}</span>}
        </div>
        <div className="flex items-center gap-1 mt-1">
          <span className="font-mono text-xs text-slate-500 uppercase tracking-widest">{label}</span>
          {trend && (
            <span className="ml-auto">
              {trend === 'up' && <TrendingUp size={12} className="text-emerald-400" />}
              {trend === 'down' && <TrendingDown size={12} className="text-rose-400" />}
              {trend === 'stable' && <Minus size={12} className="text-slate-500" />}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
