import React from 'react';
import { 
  Flame, 
  SunMedium, 
  Snowflake, 
  Building, 
  Mail, 
  Phone, 
  DollarSign, 
  Calendar, 
  Clock, 
  FileSpreadsheet, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  MessageSquare
} from 'lucide-react';
import { Lead } from '../types';

interface LeadCardProps {
  lead: Lead;
  onSelectLead: (lead: Lead) => void;
  onSyncLeadToSheets: (leadId: string) => void;
}

export const LeadCard: React.FC<LeadCardProps> = ({
  lead,
  onSelectLead,
  onSyncLeadToSheets
}) => {
  const isHot = lead.classification === 'Hot';
  const isWarm = lead.classification === 'Warm';

  const badgeColors = isHot
    ? 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-500/10'
    : isWarm
    ? 'bg-amber-50 text-amber-800 border-amber-200 ring-amber-500/10'
    : 'bg-slate-100 text-slate-700 border-slate-200 ring-slate-500/10';

  const scoreBadgeBg = isHot
    ? 'from-rose-600 to-orange-600 text-white'
    : isWarm
    ? 'from-amber-500 to-yellow-500 text-white'
    : 'from-slate-600 to-slate-700 text-white';

  const approvalStyles = {
    'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse',
    'Approved': 'bg-blue-50 text-blue-700 border-blue-200',
    'Sent': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Draft': 'bg-slate-100 text-slate-600 border-slate-200',
    'Declined': 'bg-slate-100 text-slate-500 border-slate-200'
  }[lead.approvalStatus] || 'bg-slate-100 text-slate-700 border-slate-200';

  const formattedDate = new Date(lead.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div 
      id={`lead-card-${lead.id}`}
      className={`bg-white rounded-xl border transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-xs hover:shadow-md ${
        isHot ? 'border-rose-200/80 hover:border-rose-300' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      
      {/* Card Header with Score and Classification */}
      <div className="p-4 border-b border-slate-100 bg-gradient-to-b from-slate-50/50 to-transparent">
        <div className="flex items-start justify-between gap-3">
          
          <div>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 text-xs font-bold rounded-full border ring-1 flex items-center gap-1 ${badgeColors}`}>
                {isHot ? <Flame className="w-3 h-3 text-rose-600" /> : isWarm ? <SunMedium className="w-3 h-3 text-amber-600" /> : <Snowflake className="w-3 h-3 text-slate-500" />}
                {lead.classification.toUpperCase()} LEAD
              </span>
              <span className="text-[11px] text-slate-400">
                {formattedDate}
              </span>
            </div>

            <h3 className="font-bold text-base text-slate-900 mt-1.5 font-['Space_Grotesk'] leading-snug">
              {lead.name}
            </h3>

            <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-0.5">
              <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-medium truncate">{lead.company || 'Private Inquiry'}</span>
            </div>
          </div>

          {/* Big Score Badge */}
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${scoreBadgeBg} shadow-xs flex flex-col items-center justify-center shrink-0`}>
            <span className="text-lg font-extrabold leading-none">{lead.score}</span>
            <span className="text-[9px] font-medium opacity-80 uppercase tracking-tighter">Score</span>
          </div>

        </div>

        {/* Contact info snippets */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <div className="flex items-center gap-1">
            <Mail className="w-3 h-3 text-slate-400" />
            <span className="truncate max-w-[160px]">{lead.email}</span>
          </div>
          {lead.phone && (
            <div className="flex items-center gap-1">
              <Phone className="w-3 h-3 text-slate-400" />
              <span>{lead.phone}</span>
            </div>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 space-y-3 flex-1 text-xs">
        
        {/* Deal Parameters */}
        <div className="flex flex-wrap gap-1.5">
          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-medium flex items-center gap-1">
            <span className="text-slate-400 font-normal">Service:</span>
            <span className="truncate max-w-[170px]">{lead.serviceInterested || 'General'}</span>
          </span>

          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-medium flex items-center gap-1">
            <DollarSign className="w-3 h-3 text-emerald-600 -mr-0.5" />
            <span>{lead.budget}</span>
          </span>

          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-medium flex items-center gap-1">
            <Calendar className="w-3 h-3 text-indigo-500 -mr-0.5" />
            <span>{lead.timeline}</span>
          </span>
        </div>

        {/* Qualification Summary */}
        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/60">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
            <AlertCircle className="w-3 h-3 text-orange-500" />
            <span>AI BANT Qualification</span>
            <span className="ml-auto text-[10px] text-slate-400 font-normal">Intent: <strong className="text-slate-700">{lead.buyingIntent}</strong></span>
          </div>
          <p className="text-slate-600 leading-relaxed line-clamp-2">
            {lead.qualificationSummary}
          </p>
        </div>

        {/* Recommended Action */}
        <div className="border-l-2 border-orange-500 pl-2.5 py-0.5 text-slate-700">
          <span className="font-semibold text-slate-900 block text-[11px]">Recommended Action:</span>
          <p className="text-slate-600 line-clamp-2 leading-relaxed">
            {lead.recommendedNextAction}
          </p>
        </div>

        {/* Customer inquiry preview */}
        <div className="text-slate-500 italic text-[11px] line-clamp-2 flex items-start gap-1">
          <MessageSquare className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
          <span>"{lead.message}"</span>
        </div>

      </div>

      {/* Card Footer: Approval status & Actions */}
      <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
        
        <div className="flex items-center gap-1.5">
          <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${approvalStyles}`}>
            {lead.approvalStatus}
          </span>
          
          {lead.googleSheetsSynced && (
            <span className="text-[10px] text-emerald-700 font-medium flex items-center gap-0.5" title="Synced to Google Sheets">
              <FileSpreadsheet className="w-3 h-3 text-emerald-600" />
              <span>Synced</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            id={`btn-review-${lead.id}`}
            onClick={() => onSelectLead(lead)}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1 shadow-xs"
          >
            <span>Review & Follow-Up</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

      </div>

    </div>
  );
};
