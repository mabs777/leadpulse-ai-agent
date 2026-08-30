import React, { useState, useEffect } from 'react';
import { 
  X, 
  Flame, 
  SunMedium, 
  Snowflake, 
  ShieldCheck, 
  Send, 
  Check, 
  Copy, 
  Mail, 
  Phone, 
  Building, 
  Calendar, 
  DollarSign, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  FileSpreadsheet,
  Edit3,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Ban,
  Trash2,
  History,
  LogIn,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { Lead, ApprovalStatus, LeadActivityItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { updateLeadDocument, deleteLeadDocument } from '../services/firestoreService';
import { sendEmailViaGmail } from '../services/googleWorkspaceService';

interface LeadReviewModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateLead: (updatedLead: Lead) => void;
  onSyncLeadToSheets: (leadId: string) => void;
  onDeleteLead?: (leadId: string) => void;
  onOpenGoogleWorkspace?: () => void;
}

export const LeadReviewModal: React.FC<LeadReviewModalProps> = ({
  lead,
  isOpen,
  onClose,
  onUpdateLead,
  onSyncLeadToSheets,
  onDeleteLead,
  onOpenGoogleWorkspace
}) => {
  if (!isOpen || !lead) return null;

  const { user, googleWorkspaceToken, googleWorkspaceUser, connectGoogleWorkspace } = useAuth();
  const [subject, setSubject] = useState(
    lead.approvedEmailContent?.subject || lead.personalizedEmail?.subject || ''
  );
  const [body, setBody] = useState(
    lead.approvedEmailContent?.body || lead.personalizedEmail?.body || ''
  );
  const [internalNotes, setInternalNotes] = useState(lead.notes || '');
  const [copied, setCopied] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'email' | 'history'>('email');

  useEffect(() => {
    setSubject(lead.approvedEmailContent?.subject || lead.personalizedEmail?.subject || '');
    setBody(lead.approvedEmailContent?.body || lead.personalizedEmail?.body || '');
    setInternalNotes(lead.notes || '');
    setActionSuccessMessage(null);
    setErrorMessage(null);
  }, [lead]);

  const isHot = lead.classification === 'Hot';
  const isWarm = lead.classification === 'Warm';

  const handleCopyEmail = () => {
    const fullText = `Subject: ${subject}\n\n${body}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  /**
   * Approve and send directly via connected Gmail or mark as sent
   */
  const handleApproveAndSend = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    const now = new Date().toISOString();
    const repName = user?.displayName || user?.email || 'Sales Representative';
    let deliveryMessageId = '';

    try {
      // 1. If Google Workspace token is connected, send real email via Gmail API
      if (googleWorkspaceToken) {
        try {
          const gmailResult = await sendEmailViaGmail(
            googleWorkspaceToken,
            lead.email,
            subject,
            body,
            { senderName: googleWorkspaceUser?.name || repName }
          );
          deliveryMessageId = gmailResult.messageId;
        } catch (gmailErr: any) {
          console.error('Gmail send error:', gmailErr);
          // If token expired or permission missing, report clearly
          throw new Error(`Gmail API failed to dispatch: ${gmailErr.message || 'Check Gmail permissions'}`);
        }
      }

      const updatedApprovedContent = {
        subject,
        body,
        approvedAt: now,
        sentAt: now,
        approvedBy: repName
      };

      const updatedLead: Lead = {
        ...lead,
        approvalStatus: 'Sent',
        notes: internalNotes,
        approvedEmailContent: updatedApprovedContent,
        emailDelivery: {
          sent: true,
          timestamp: now,
          messageId: deliveryMessageId || `msg-${Date.now()}`,
          senderEmail: googleWorkspaceUser?.email || user?.email || 'sales-rep@leadpulse.local',
          recipientEmail: lead.email
        }
      };

      if (user) {
        await updateLeadDocument(user.uid, lead.id, {
          approvalStatus: 'Sent',
          notes: internalNotes,
          approvedEmailContent: updatedApprovedContent,
          emailDelivery: updatedLead.emailDelivery
        }, {
          type: 'sent',
          description: googleWorkspaceToken 
            ? `Follow-up email approved and dispatched via connected Gmail to ${lead.email}` 
            : `Follow-up email approved and recorded as dispatched to ${lead.email}`,
          actor: repName
        });
      } else {
        await fetch(`/api/leads/${lead.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedLead)
        });
      }

      onUpdateLead(updatedLead);
      setActionSuccessMessage(
        googleWorkspaceToken 
          ? `Follow-up email successfully sent to ${lead.email} via Gmail!` 
          : 'Follow-up email approved and marked as Sent in database!'
      );
      setTimeout(() => {
        setActionSuccessMessage(null);
      }, 4000);
    } catch (err: any) {
      console.error('Failed to update lead approval', err);
      setErrorMessage(err.message || 'Failed to dispatch approved email.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    const now = new Date().toISOString();
    const repName = user?.displayName || user?.email || 'Sales Representative';

    const updatedApprovedContent = {
      subject,
      body,
      approvedAt: now,
      approvedBy: repName
    };

    const updatedLead: Lead = {
      ...lead,
      notes: internalNotes,
      approvedEmailContent: updatedApprovedContent
    };

    try {
      if (user) {
        await updateLeadDocument(user.uid, lead.id, {
          notes: internalNotes,
          approvedEmailContent: updatedApprovedContent
        }, {
          type: 'edited',
          description: 'Follow-up email draft or internal notes updated',
          actor: repName
        });
      } else {
        await fetch(`/api/leads/${lead.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedLead)
        });
      }

      onUpdateLead(updatedLead);
      setActionSuccessMessage('Custom draft changes saved.');
      setTimeout(() => setActionSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Failed to save draft', err);
      setErrorMessage(err.message || 'Failed to save draft to database.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeclineLead = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    const repName = user?.displayName || user?.email || 'Sales Representative';

    const updatedLead: Lead = {
      ...lead,
      approvalStatus: 'Declined',
      notes: internalNotes ? `${internalNotes} | Marked as declined` : 'Marked as declined'
    };

    try {
      if (user) {
        await updateLeadDocument(user.uid, lead.id, {
          approvalStatus: 'Declined',
          notes: updatedLead.notes
        }, {
          type: 'declined',
          description: 'Lead marked as declined / low commercial match',
          actor: repName
        });
      } else {
        await fetch(`/api/leads/${lead.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedLead)
        });
      }

      onUpdateLead(updatedLead);
      setActionSuccessMessage('Lead marked as Declined.');
      setTimeout(() => setActionSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Failed to decline lead', err);
      setErrorMessage(err.message || 'Failed to decline lead.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to permanently delete lead "${lead.name}"?`)) return;
    setIsSaving(true);
    try {
      if (user) {
        await deleteLeadDocument(user.uid, lead.id);
      } else {
        await fetch(`/api/leads/${lead.id}`, { method: 'DELETE' });
      }
      if (onDeleteLead) onDeleteLead(lead.id);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to delete lead from database.');
      setIsSaving(false);
    }
  };

  const mailtoLink = `mailto:${encodeURIComponent(lead.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 lg:p-6">
      <div 
        id="lead-review-dialog"
        className="bg-white w-full max-w-5xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-150"
      >
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-['Space_Grotesk'] font-extrabold text-base shadow-sm ${
              isHot ? 'bg-gradient-to-tr from-rose-600 to-orange-500 text-white' : isWarm ? 'bg-gradient-to-tr from-amber-500 to-yellow-500 text-white' : 'bg-slate-700 text-slate-200'
            }`}>
              {lead.score}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold font-['Space_Grotesk'] leading-tight">
                  {lead.name}
                </h2>
                <span className={`px-2 py-0.5 text-xs font-bold rounded-full border ${
                  isHot ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : isWarm ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-slate-700 text-slate-300 border-slate-600'
                }`}>
                  {lead.classification.toUpperCase()} ({lead.score}/100)
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {lead.company || 'Private Customer'} • Ingested {new Date(lead.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDelete}
              disabled={isSaving}
              className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
              title="Delete lead record"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Human In The Loop Notice Banner */}
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-6 py-2.5 flex items-center justify-between text-xs text-amber-900 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong className="font-semibold text-amber-950">Human-In-The-Loop Approval Gate:</strong> This email was drafted by Gemini AI and will NEVER send automatically without explicit human review and confirmation.
            </span>
          </div>
          <span className="hidden md:inline font-mono text-[11px] text-amber-800 bg-amber-200/60 px-2 py-0.5 rounded">
            Status: {lead.approvalStatus}
          </span>
        </div>

        {/* Feedback / Error message banner */}
        {actionSuccessMessage && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2 flex items-center gap-2 text-xs font-semibold text-emerald-800 shrink-0 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="bg-rose-50 border-b border-rose-200 px-6 py-2 flex items-center gap-2 text-xs font-semibold text-rose-800 shrink-0 animate-in fade-in">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Modal Scrollable Workspace */}
        <div className="overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 text-xs">
          
          {/* Left Column: Lead Analysis & Context (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* Contact & Scope Details */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2.5">
              <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-500">
                Contact & Scope Details
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <a href={`mailto:${lead.email}`} className="text-orange-600 hover:underline truncate">
                    {lead.email}
                  </a>
                </div>

                {lead.phone && (
                  <div className="flex items-center gap-2 text-slate-700">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{lead.phone}</span>
                  </div>
                )}

                <div className="flex items-center gap-2 text-slate-700">
                  <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold text-slate-900">{lead.company || 'Not Specified'}</span>
                </div>

                <div className="pt-2 border-t border-slate-200/60 grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">Stated Budget:</span>
                    <strong className="text-emerald-700 font-semibold">{lead.budget}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Timeline:</span>
                    <strong className="text-slate-800">{lead.timeline}</strong>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 text-[11px] block">Service of Interest:</span>
                  <span className="font-medium text-slate-800">{lead.serviceInterested || 'General Service'}</span>
                </div>
              </div>
            </div>

            {/* Original Customer Message */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
                <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                <span>Original Customer Inquiry</span>
              </div>
              <p className="text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs italic leading-relaxed whitespace-pre-wrap">
                "{lead.message}"
              </p>
            </div>

            {/* AI BANT Evaluation */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                  <span>AI Qualification Breakdown</span>
                </span>
                <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-semibold rounded text-[11px]">
                  Intent: {lead.buyingIntent}
                </span>
              </div>

              {/* Summary */}
              <p className="text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                {lead.qualificationSummary}
              </p>

              {/* Signals */}
              {lead.intentSignals && lead.intentSignals.length > 0 && (
                <div>
                  <span className="font-semibold text-emerald-800 text-[11px] block mb-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Positive Intent Signals ({lead.intentSignals.length})</span>
                  </span>
                  <ul className="space-y-1 pl-4 text-slate-600 list-disc text-[11px]">
                    {lead.intentSignals.map((sig, idx) => (
                      <li key={idx}>{sig}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Risks */}
              {lead.riskSignals && lead.riskSignals.length > 0 && (
                <div>
                  <span className="font-semibold text-amber-800 text-[11px] block mb-1 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Potential Objections / Gaps ({lead.riskSignals.length})</span>
                  </span>
                  <ul className="space-y-1 pl-4 text-slate-600 list-disc text-[11px]">
                    {lead.riskSignals.map((risk, idx) => (
                      <li key={idx}>{risk}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recommended Action */}
              <div className="bg-orange-50/70 p-3 rounded-lg border border-orange-200 text-slate-800">
                <span className="font-bold text-orange-950 block text-[11px] mb-0.5">
                  Recommended Next Sales Action:
                </span>
                <p className="text-slate-700 leading-relaxed">
                  {lead.recommendedNextAction}
                </p>
              </div>

            </div>

            {/* Internal CRM Notes */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
              <label className="font-bold text-slate-700 block text-[11px] uppercase tracking-wider">
                Internal Rep Notes
              </label>
              <textarea
                rows={2}
                placeholder="Add notes for your team (e.g., 'Spoke on phone, scheduled demo for Friday')..."
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-xs focus:outline-hidden focus:ring-1 focus:ring-orange-500"
              />
            </div>

          </div>

          {/* Right Column: Personalized Email Follow-Up Workspace / Activity History (7 cols) */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            
            {/* Tab selector */}
            <div className="flex bg-slate-100 p-1 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setActiveTab('email')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                  activeTab === 'email' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Follow-Up Email Draft</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                  activeTab === 'history' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Activity & Delivery Status</span>
              </button>
            </div>

            {activeTab === 'email' ? (
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex-1 flex flex-col space-y-4">
                
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Edit3 className="w-4 h-4 text-orange-600" />
                      <span>Personalized Follow-Up Email Draft</span>
                    </h3>
                    <p className="text-slate-400 text-[11px]">
                      Edit draft directly. Nothing is sent without your explicit approval.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {googleWorkspaceToken ? (
                      <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md font-medium border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Gmail Connected ({googleWorkspaceUser?.email})</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenGoogleWorkspace || connectGoogleWorkspace}
                        className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-medium border border-slate-200 flex items-center gap-1 transition-colors"
                      >
                        <LogIn className="w-3 h-3 text-slate-500" />
                        <span>Connect Gmail</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Subject Input */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-[11px]">
                    Email Subject Line:
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium text-xs focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                {/* Email Body Textarea */}
                <div className="flex-1 flex flex-col min-h-[220px]">
                  <label className="block font-semibold text-slate-700 mb-1 text-[11px] flex items-center justify-between">
                    <span>Email Body:</span>
                    <span className="text-slate-400 font-normal">{body.length} characters</span>
                  </label>
                  <textarea
                    rows={10}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="w-full flex-1 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs leading-relaxed font-sans focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-none"
                  />
                </div>

                {/* Delivery & Approval status banner */}
                {lead.emailDelivery?.sent && (
                  <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-[11px] text-emerald-800 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <strong>Email Sent Successfully: </strong>
                        <span>Dispatched to {lead.email} on {new Date(lead.emailDelivery.timestamp || '').toLocaleString()}</span>
                      </div>
                    </div>
                    {lead.emailDelivery.messageId && (
                      <span className="font-mono text-[10px] text-emerald-600 bg-emerald-100/60 px-1.5 py-0.5 rounded">
                        ID: {lead.emailDelivery.messageId.slice(0, 12)}...
                      </span>
                    )}
                  </div>
                )}

                {/* Action Toolbar */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      id="btn-copy-email"
                      onClick={handleCopyEmail}
                      className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                      title="Copy subject and body to clipboard"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                      <span>{copied ? 'Copied!' : 'Copy Email'}</span>
                    </button>

                    <a
                      href={mailtoLink}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                      title="Open draft in your local email client"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                      <span>Open in Mail</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      disabled={isSaving}
                      className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg transition-colors"
                    >
                      Save Draft
                    </button>
                  </div>

                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={handleDeclineLead}
                      disabled={isSaving}
                      className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1"
                      title="Mark lead as low priority or declined"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>

                    <button
                      type="button"
                      id="btn-approve-and-send"
                      onClick={handleApproveAndSend}
                      disabled={isSaving}
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{googleWorkspaceToken ? 'Approve & Send via Gmail' : 'Approve & Mark as Sent'}</span>
                    </button>
                  </div>

                </div>

              </div>
            ) : (
              /* Activity & Audit History View */
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex-1 flex flex-col space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                    <History className="w-4 h-4 text-orange-600" />
                    <span>Lead Activity & Audit History</span>
                  </h3>
                  <p className="text-slate-400 text-[11px]">
                    Chronological audit log of all automated evaluations and sales team actions
                  </p>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto max-h-[350px] pr-2">
                  {lead.activityHistory && lead.activityHistory.length > 0 ? (
                    lead.activityHistory.map((item) => (
                      <div key={item.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-start gap-3">
                        <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                          {item.type === 'created' ? '📥' : item.type === 'sent' ? '✉️' : item.type === 'approved' ? '✅' : item.type === 'synced' ? '📊' : '📝'}
                        </div>
                        <div className="flex-1 min-w-0 text-xs">
                          <p className="text-slate-800 font-medium">{item.description}</p>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                            <span>{new Date(item.timestamp).toLocaleString()}</span>
                            {item.actor && (
                              <>
                                <span>•</span>
                                <span className="text-slate-600 font-medium">Actor: {item.actor}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-400">
                      <History className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p>No activity history logged yet.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};
