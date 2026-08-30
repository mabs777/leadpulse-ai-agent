import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  Flame, 
  SunMedium, 
  Snowflake, 
  Send, 
  CheckCircle2, 
  AlertCircle,
  Building,
  Mail,
  Phone,
  DollarSign,
  Calendar,
  Layers,
  HelpCircle,
  RefreshCw,
  FileSpreadsheet
} from 'lucide-react';
import { Lead, LeadIntakeInput, AIQualificationResult } from '../types';
import { useAuth } from '../context/AuthContext';
import { createLeadDocument, updateLeadDocument } from '../services/firestoreService';
import { syncLeadsToGoogleSpreadsheet } from '../services/googleWorkspaceService';

interface LeadIntakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLeadCreated: (newLead: Lead) => void;
}

const PRESETS = [
  {
    label: '🔥 Hot Enterprise Lead',
    description: 'High budget ($40k), urgent deadline (<2 wks), decision maker',
    data: {
      name: 'Jordan Sterling',
      email: 'jordan.sterling@apexhealthnetwork.com',
      phone: '+1 (555) 492-8819',
      company: 'Apex Health Network',
      serviceInterested: 'Custom Software & Portal Development',
      budget: '$30,000 - $75,000',
      timeline: 'Immediate (Within 2 weeks)',
      message: 'Our clinical staff is losing 3 hours daily battling legacy spreadsheet scheduling across our 6 diagnostic facilities. We have executive sign-off and $50k earmarked in Q3 for a HIPAA-compliant staff portal with EHR sync. Can we book a 20-minute architecture review this Wednesday at 10 AM?'
    }
  },
  {
    label: '🌤️ Warm Agency Retainer',
    description: 'Good budget ($10k-$15k), multi-vendor review, 1-2 months',
    data: {
      name: 'Rachel Kim',
      email: 'rachel@summitretailgroup.co',
      phone: '+1 (555) 310-7722',
      company: 'Summit Retail Group',
      serviceInterested: 'Digital Marketing & Paid Growth',
      budget: '$5,000 - $15,000',
      timeline: '1-3 Months',
      message: 'We are looking to scale customer acquisition for our 3 regional apparel showrooms. Currently reviewing 3 boutique agencies for an omni-channel growth retainer. Please send case studies of multi-location retail brands and your pricing tiers for our committee review next month.'
    }
  },
  {
    label: '❄️ Cold Idea-Stage Inquiry',
    description: 'Sub-$2k budget, no traction, speculative equity proposal',
    data: {
      name: 'Kyle Morris',
      email: 'kyle.ideas.stealth@gmail.com',
      phone: '+1 (555) 888-0199',
      company: 'Stealth Startup Concept',
      serviceInterested: 'Custom Software & Portal Development',
      budget: 'Under $2,000 / Speculative',
      timeline: 'Exploratory / Planning',
      message: 'I have a game-changing idea for an AI app connecting pet owners with mobile groomers. I have no budget right now but I want an agency to build the prototype in exchange for 20% equity once we raise venture capital on AngelList.'
    }
  }
];

const SERVICE_OPTIONS = [
  'Custom Software & Portal Development',
  'Digital Marketing & Paid Growth',
  'Commercial HVAC & Facilities Maintenance',
  'AI Integration & Workflow Automation',
  'Strategic Advisory & Consulting',
  'E-Commerce Storefront Re-architecture',
  'Other / Custom Scope'
];

const BUDGET_OPTIONS = [
  'Under $2,000 / Speculative',
  '$2,000 - $5,000',
  '$5,000 - $15,000',
  '$15,000 - $30,000',
  '$30,000 - $75,000',
  '$75,000+'
];

const TIMELINE_OPTIONS = [
  'Immediate (Within 2 weeks)',
  'Within 30 days',
  '1-3 Months',
  'Exploratory / Planning'
];

export const LeadIntakeModal: React.FC<LeadIntakeModalProps> = ({
  isOpen,
  onClose,
  onLeadCreated
}) => {
  const { user, sheetsConfig, googleWorkspaceToken } = useAuth();
  const [formData, setFormData] = useState<LeadIntakeInput>({
    name: '',
    email: '',
    phone: '',
    company: '',
    serviceInterested: SERVICE_OPTIONS[0],
    budget: BUDGET_OPTIONS[2],
    timeline: TIMELINE_OPTIONS[1],
    message: ''
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleApplyPreset = (presetData: LeadIntakeInput) => {
    setFormData({ ...presetData });
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Basic validation
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setErrorMessage('Please fill in required fields: Name, Email, and Project Message.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setErrorMessage('Please provide a valid email address.');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisStep('Ingesting inbound lead parameters...');

    try {
      // Step 1: Call server Gemini analysis
      setAnalysisStep('Consulting Gemini AI: Evaluating commercial BANT signals & intent...');
      const response = await fetch('/api/leads/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error(`Server qualification returned status ${response.status}`);
      }

      const data = await response.json();
      const qualificationResult: AIQualificationResult = data.result;

      setAnalysisStep('Generating score, intent signals, and drafting human-in-the-loop email...');

      const leadId = `lead-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const now = new Date().toISOString();

      let isSyncedToSheets = false;
      let targetSheetId = sheetsConfig.spreadsheetId;
      let targetSheetName = sheetsConfig.spreadsheetTitle || sheetsConfig.sheetName;

      const newLeadPayload: Lead = {
        ...formData,
        ...qualificationResult,
        id: leadId,
        userId: user?.uid,
        createdAt: now,
        updatedAt: now,
        approvalStatus: 'Pending Approval',
        hotLeadAlertSent: qualificationResult.classification === 'Hot' || qualificationResult.score >= 75,
        googleSheetsSynced: false,
        notes: `Intake qualified via ${data.engine || 'AI Engine'}`
      };

      // Step 2: Store in Firestore database
      setAnalysisStep('Persisting qualified record to Firestore production database...');
      let finalLead = newLeadPayload;
      if (user) {
        finalLead = await createLeadDocument(user.uid, newLeadPayload);
      } else {
        const saveResponse = await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newLeadPayload)
        });
        if (saveResponse.ok) {
          const resJson = await saveResponse.json();
          finalLead = resJson.lead;
        }
      }

      // Step 3: Optional Automatic Google Sheets Sync if enabled
      if (sheetsConfig.autoSyncOnIntake && googleWorkspaceToken && sheetsConfig.spreadsheetId) {
        try {
          setAnalysisStep('Auto-syncing record to configured Google Spreadsheet...');
          const syncRes = await syncLeadsToGoogleSpreadsheet(
            googleWorkspaceToken,
            sheetsConfig.spreadsheetId,
            [finalLead],
            { sheetName: sheetsConfig.sheetName || 'Qualified Leads' }
          );

          if (syncRes.addedCount > 0) {
            isSyncedToSheets = true;
            finalLead.googleSheetsSynced = true;
            finalLead.syncedSheetId = sheetsConfig.spreadsheetId;
            finalLead.syncedSheetName = targetSheetName;

            if (user) {
              await updateLeadDocument(user.uid, finalLead.id, {
                googleSheetsSynced: true,
                syncedSheetId: sheetsConfig.spreadsheetId,
                syncedSheetName: targetSheetName
              }, {
                type: 'synced',
                description: `Auto-synchronized on intake to Google Sheet: "${targetSheetName}"`,
                actor: 'Auto-Sync Engine'
              });
            }
          }
        } catch (syncErr) {
          console.warn('Auto-sync to Google Sheets encountered note:', syncErr);
        }
      }

      // Step 4: Finish and notify parent
      setIsAnalyzing(false);
      onLeadCreated(finalLead);
      onClose();
    } catch (err: any) {
      console.error('Lead qualification error:', err);
      setIsAnalyzing(false);
      setErrorMessage(err.message || 'An error occurred during AI analysis. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div 
        id="lead-intake-dialog"
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-150"
      >
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-600 to-orange-500 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold font-['Space_Grotesk'] leading-snug">
                Inbound Lead Intake & AI Evaluation
              </h2>
              <p className="text-xs text-slate-400">
                Simulate or ingest a customer inquiry for instant BANT scoring & follow-up draft
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isAnalyzing}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Loading Overlay */}
        {isAnalyzing && (
          <div className="p-8 text-center bg-slate-50 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-orange-600 animate-spin" />
            <h3 className="font-bold text-slate-800 font-['Space_Grotesk'] text-base">
              Analyzing & Scoring Lead...
            </h3>
            <p className="text-xs text-slate-500 font-medium animate-pulse">
              {analysisStep}
            </p>
          </div>
        )}

        {/* Form Body */}
        {!isAnalyzing && (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs overflow-y-auto max-h-[80vh]">
            
            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Quick Test Presets */}
            <div>
              <label className="block text-slate-700 font-semibold mb-1.5 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-orange-600" />
                <span>One-Click Test Presets (SMB Scenarios):</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(p.data)}
                    className="p-2.5 text-left rounded-xl border border-slate-200 hover:border-orange-400 bg-slate-50/70 hover:bg-orange-50/40 transition-all group"
                  >
                    <div className="font-bold text-slate-900 group-hover:text-orange-700">{p.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">{p.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Contact details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Alex Morgan"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. alex@company.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Company / Organization Name
                </label>
                <input
                  type="text"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  placeholder="e.g. Acme Corp"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-hidden"
                />
              </div>
            </div>

            {/* Scope details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Service Required</label>
                <select
                  value={formData.serviceInterested}
                  onChange={(e) => setFormData({ ...formData, serviceInterested: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-hidden"
                >
                  {SERVICE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Stated Budget</label>
                <select
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-hidden"
                >
                  {BUDGET_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Stated Timeline</label>
                <select
                  value={formData.timeline}
                  onChange={(e) => setFormData({ ...formData, timeline: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-hidden"
                >
                  {TIMELINE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Inbound Message */}
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Customer Message / Project Scope <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="Paste the inquiry message received from contact form, email, or chat..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-hidden"
              />
            </div>

            {/* Auto-sync indicator notice */}
            {sheetsConfig.autoSyncOnIntake && sheetsConfig.spreadsheetId && (
              <div className="p-2.5 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-800 text-[11px] flex items-center gap-2">
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  <strong>Auto-Sync Enabled:</strong> This lead will be automatically appended to "{sheetsConfig.spreadsheetTitle || 'Selected Spreadsheet'}" upon qualification.
                </span>
              </div>
            )}

            {/* Modal Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                id="btn-submit-lead-evaluation"
                className="px-5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-500 hover:to-rose-500 rounded-lg shadow-md shadow-orange-600/20 transition-all flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Evaluate & Qualify Lead</span>
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};
