import React from 'react';
import { 
  Flame, 
  SunMedium, 
  Snowflake, 
  Building, 
  FileSpreadsheet, 
  ArrowRight,
  Trash2
} from 'lucide-react';
import { Lead } from '../types';

interface LeadTableProps {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
  onSyncLeadToSheets: (leadId: string) => void;
  onDeleteLead: (leadId: string) => void;
}

export const LeadTable: React.FC<LeadTableProps> = ({
  leads,
  onSelectLead,
  onSyncLeadToSheets,
  onDeleteLead
}) => {
  if (leads.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
        <p className="text-slate-500 font-medium">No leads match the current filters.</p>
        <p className="text-slate-400 text-xs mt-1">Try broadening your search or resetting filters.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          
          <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
            <tr>
              <th className="py-3 px-4">Score & Class</th>
              <th className="py-3 px-4">Lead & Company</th>
              <th className="py-3 px-4">Service & Budget</th>
              <th className="py-3 px-4">Intent</th>
              <th className="py-3 px-4 min-w-[220px]">AI Summary & Next Action</th>
              <th className="py-3 px-4">Human Gate</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-slate-700">
            {leads.map((lead) => {
              const isHot = lead.classification === 'Hot';
              const isWarm = lead.classification === 'Warm';

              const scoreBg = isHot
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : isWarm
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-slate-100 text-slate-700 border-slate-200';

              const approvalStyles = {
                'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-200',
                'Approved': 'bg-blue-50 text-blue-700 border-blue-200',
                'Sent': 'bg-emerald-50 text-emerald-700 border-emerald-200',
                'Draft': 'bg-slate-100 text-slate-600 border-slate-200',
                'Declined': 'bg-slate-100 text-slate-500 border-slate-200'
              }[lead.approvalStatus] || 'bg-slate-100 text-slate-700 border-slate-200';

              return (
                <tr 
                  key={lead.id} 
                  id={`lead-row-${lead.id}`}
                  className="hover:bg-slate-50/70 transition-colors group"
                >
                  {/* Score & Class */}
                  <td className="py-3.5 px-4 align-top">
                    <div className="flex items-center gap-2">
                      <div className={`w-9 h-9 rounded-lg border font-bold flex items-center justify-center font-['Space_Grotesk'] text-sm shrink-0 ${scoreBg}`}>
                        {lead.score}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900 flex items-center gap-1 text-xs">
                          {isHot && <Flame className="w-3.5 h-3.5 text-rose-600 inline" />}
                          {isWarm && <SunMedium className="w-3.5 h-3.5 text-amber-600 inline" />}
                          {!isHot && !isWarm && <Snowflake className="w-3.5 h-3.5 text-slate-400 inline" />}
                          {lead.classification}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {new Date(lead.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Lead & Company */}
                  <td className="py-3.5 px-4 align-top">
                    <div className="font-semibold text-slate-900">{lead.name}</div>
                    <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                      <Building className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate max-w-[150px]">{lead.company || 'Private'}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate max-w-[160px]">{lead.email}</div>
                  </td>

                  {/* Service & Budget */}
                  <td className="py-3.5 px-4 align-top">
                    <div className="font-medium text-slate-800 truncate max-w-[160px]" title={lead.serviceInterested}>
                      {lead.serviceInterested || 'General'}
                    </div>
                    <div className="text-emerald-700 font-semibold mt-0.5">{lead.budget}</div>
                    <div className="text-[10px] text-slate-400">{lead.timeline}</div>
                  </td>

                  {/* Buying Intent */}
                  <td className="py-3.5 px-4 align-top">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                      {lead.buyingIntent}
                    </span>
                  </td>

                  {/* Summary & Recommended Next Action */}
                  <td className="py-3.5 px-4 align-top">
                    <p className="text-slate-700 font-medium line-clamp-1 mb-1">
                      {lead.qualificationSummary}
                    </p>
                    <div className="text-slate-500 text-[11px] line-clamp-1 border-l-2 border-orange-500 pl-2">
                      <span className="font-medium text-slate-700">Action:</span> {lead.recommendedNextAction}
                    </div>
                  </td>

                  {/* Human Review Status */}
                  <td className="py-3.5 px-4 align-top">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border inline-block ${approvalStyles}`}>
                      {lead.approvalStatus}
                    </span>
                    {lead.googleSheetsSynced && (
                      <div className="text-[10px] text-emerald-600 flex items-center gap-1 mt-1 font-medium">
                        <FileSpreadsheet className="w-3 h-3" />
                        <span>Synced</span>
                      </div>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 align-top text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onSelectLead(lead)}
                        className="px-2.5 py-1 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors flex items-center gap-1"
                        title="Review and edit follow-up email"
                      >
                        <span>Review</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>

                      <button
                        onClick={() => onDeleteLead(lead.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors rounded"
                        title="Remove Lead"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>

                </tr>
              );
            })}
          </tbody>

        </table>
      </div>
    </div>
  );
};
