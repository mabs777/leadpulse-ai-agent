import React from 'react';
import { Flame, ArrowRight, X, Clock, AlertTriangle } from 'lucide-react';
import { Lead } from '../types';

interface HotLeadBannerProps {
  hotLead: Lead | null;
  onReviewLead: (lead: Lead) => void;
  onDismiss: () => void;
}

export const HotLeadBanner: React.FC<HotLeadBannerProps> = ({
  hotLead,
  onReviewLead,
  onDismiss
}) => {
  if (!hotLead) return null;

  return (
    <div 
      id="hot-lead-toast-banner"
      className="mb-6 bg-gradient-to-r from-rose-600 via-orange-600 to-amber-600 text-white rounded-xl shadow-lg shadow-orange-600/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in slide-in-from-top-2 duration-200"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
          <Flame className="w-6 h-6 text-white animate-bounce" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider bg-white/25 px-2 py-0.5 rounded-full">
              Hot Lead Alert ({hotLead.score}/100)
            </span>
            <span className="text-xs text-rose-100 hidden sm:inline">
              Instant notification sent to sales rep
            </span>
          </div>
          <p className="font-semibold text-sm mt-0.5">
            <strong>{hotLead.name}</strong> from <strong>{hotLead.company || 'Enterprise Customer'}</strong> requires fast follow-up: "{hotLead.serviceInterested}"
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
        <button
          onClick={() => onReviewLead(hotLead)}
          className="px-3.5 py-1.5 bg-white text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-lg shadow-xs transition-colors flex items-center gap-1"
        >
          <span>Review Draft</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onDismiss}
          className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          title="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
