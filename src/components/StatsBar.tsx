import React from 'react';
import { 
  Users, 
  Flame, 
  SunMedium, 
  Snowflake, 
  Clock, 
  TrendingUp 
} from 'lucide-react';
import { Lead } from '../types';

interface StatsBarProps {
  leads: Lead[];
  onSelectFilterClassification?: (c: 'All' | 'Hot' | 'Warm' | 'Cold') => void;
  onSelectPendingApproval?: () => void;
}

export const StatsBar: React.FC<StatsBarProps> = ({
  leads,
  onSelectFilterClassification,
  onSelectPendingApproval
}) => {
  const total = leads.length;
  const hotLeads = leads.filter(l => l.classification === 'Hot');
  const warmLeads = leads.filter(l => l.classification === 'Warm');
  const coldLeads = leads.filter(l => l.classification === 'Cold');
  const pendingApprovals = leads.filter(l => l.approvalStatus === 'Pending Approval');
  
  const avgScore = total > 0 
    ? Math.round(leads.reduce((acc, curr) => acc + curr.score, 0) / total) 
    : 0;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
      
      {/* Total Leads */}
      <button 
        type="button"
        id="stat-total-leads"
        onClick={() => onSelectFilterClassification?.('All')}
        className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs hover:border-slate-300 transition-all text-left group"
      >
        <div className="flex items-center justify-between text-slate-500 mb-1.5">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Leads</span>
          <Users className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
        </div>
        <div className="text-2xl font-bold text-slate-800 font-['Space_Grotesk']">{total}</div>
        <div className="text-[11px] text-slate-500 mt-0.5">All ingested inquiries</div>
      </button>

      {/* Hot Leads */}
      <button 
        type="button"
        id="stat-hot-leads"
        onClick={() => onSelectFilterClassification?.('Hot')}
        className="bg-gradient-to-br from-rose-50 to-orange-50/50 p-3.5 rounded-xl border border-rose-200/80 shadow-xs hover:border-rose-300 transition-all text-left group"
      >
        <div className="flex items-center justify-between text-rose-600 mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-700">Hot Leads</span>
          <Flame className="w-4 h-4 text-rose-500 group-hover:scale-110 transition-transform" />
        </div>
        <div className="text-2xl font-bold text-rose-700 font-['Space_Grotesk']">{hotLeads.length}</div>
        <div className="text-[11px] text-rose-600/80 mt-0.5">Score ≥ 75 | Immediate</div>
      </button>

      {/* Warm Leads */}
      <button 
        type="button"
        id="stat-warm-leads"
        onClick={() => onSelectFilterClassification?.('Warm')}
        className="bg-gradient-to-br from-amber-50 to-yellow-50/40 p-3.5 rounded-xl border border-amber-200/80 shadow-xs hover:border-amber-300 transition-all text-left group"
      >
        <div className="flex items-center justify-between text-amber-700 mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-800">Warm Leads</span>
          <SunMedium className="w-4 h-4 text-amber-500 group-hover:rotate-45 transition-transform" />
        </div>
        <div className="text-2xl font-bold text-amber-800 font-['Space_Grotesk']">{warmLeads.length}</div>
        <div className="text-[11px] text-amber-700/80 mt-0.5">Score 50-74 | Nurture</div>
      </button>

      {/* Cold Leads */}
      <button 
        type="button"
        id="stat-cold-leads"
        onClick={() => onSelectFilterClassification?.('Cold')}
        className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 shadow-xs hover:border-slate-300 transition-all text-left group"
      >
        <div className="flex items-center justify-between text-slate-600 mb-1.5">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">Cold Leads</span>
          <Snowflake className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" />
        </div>
        <div className="text-2xl font-bold text-slate-700 font-['Space_Grotesk']">{coldLeads.length}</div>
        <div className="text-[11px] text-slate-500 mt-0.5">Score &lt; 50 | Low match</div>
      </button>

      {/* Needs Approval */}
      <button 
        type="button"
        id="stat-pending-approval"
        onClick={onSelectPendingApproval}
        className="bg-gradient-to-br from-indigo-50 to-blue-50/40 p-3.5 rounded-xl border border-indigo-200/80 shadow-xs hover:border-indigo-300 transition-all text-left group"
      >
        <div className="flex items-center justify-between text-indigo-700 mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-800">Need Review</span>
          <Clock className="w-4 h-4 text-indigo-500 group-hover:scale-110 transition-transform" />
        </div>
        <div className="text-2xl font-bold text-indigo-800 font-['Space_Grotesk']">{pendingApprovals.length}</div>
        <div className="text-[11px] text-indigo-700/80 mt-0.5">Human review gate</div>
      </button>

      {/* Average Score */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs text-left">
        <div className="flex items-center justify-between text-slate-500 mb-1.5">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">Avg Lead Score</span>
          <TrendingUp className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="text-2xl font-bold text-slate-800 font-['Space_Grotesk']">{avgScore} <span className="text-sm font-normal text-slate-400">/100</span></div>
        <div className="text-[11px] text-slate-500 mt-0.5">Across all inquiries</div>
      </div>

    </div>
  );
};
