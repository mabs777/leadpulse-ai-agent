import React, { useState } from 'react';
import { 
  X, 
  BookOpen, 
  Key, 
  ShieldCheck, 
  Terminal, 
  Copy, 
  Check, 
  AlertCircle, 
  Server, 
  CheckCircle2, 
  Sparkles,
  Info
} from 'lucide-react';

interface SetupGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SetupGuideModal: React.FC<SetupGuideModalProps> = ({
  isOpen,
  onClose
}) => {
  if (!isOpen) return null;

  const [copiedEnv, setCopiedEnv] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const envSample = `# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
GEMINI_API_KEY="AIzaSy..."

# APP_URL: The URL where this applet is hosted.
APP_URL="https://your-domain.run.app"

# HOT_LEAD_NOTIFICATION_EMAIL: Optional email to receive instant alerts when a Hot lead arrives.
HOT_LEAD_NOTIFICATION_EMAIL="sales-team@yourcompany.com"

# GOOGLE_SHEETS_WEBHOOK_URL: Optional Google Apps Script or Zapier webhook URL to auto-sync leads.
GOOGLE_SHEETS_WEBHOOK_URL="https://script.google.com/macros/s/.../exec"`;

  const curlSample = `curl -X POST https://your-domain.run.app/api/webhook/lead \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Alex Mercer",
    "email": "alex@infrasystems.com",
    "phone": "+1 (555) 777-8899",
    "company": "InfraSystems Global",
    "serviceInterested": "Commercial HVAC & Facilities Maintenance",
    "budget": "$30,000 - $75,000",
    "timeline": "Immediate (Within 2 weeks)",
    "message": "We need quarterly preventative maintenance contracts across 5 commercial data center sites."
  }'`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div 
        id="setup-guide-dialog"
        className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-150 text-xs max-h-[92vh]"
      >
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold font-['Space_Grotesk'] leading-snug">
                Production Setup Guide & Integration Architecture
              </h2>
              <p className="text-xs text-slate-400">
                Environment configuration, security boundaries, and webhook documentation
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          
          {/* Strict Human-In-The-Loop & Sales Ethics Callout */}
          <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              <span>Core Principles: Human-in-the-Loop & Realistic Qualification</span>
            </div>
            <p className="text-amber-800 leading-relaxed text-[11px]">
              • <strong>No Conversion Guarantees:</strong> AI provides probabilistic lead scoring and BANT signal extraction based on user-submitted text. It is an intelligent operational decision-support tool, not a guarantee of closed sales, signed contracts, or revenue conversion.
            </p>
            <p className="text-amber-800 leading-relaxed text-[11px]">
              • <strong>Human-in-the-Loop Safeguard:</strong> All customer-facing communication drafts must be reviewed and approved by an authorized team member prior to sending.
            </p>
          </div>

          {/* Environment Variables Reference */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Key className="w-4 h-4 text-orange-600" />
                <span>Environment Variables (<code className="font-mono text-xs">.env</code>)</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(envSample);
                  setCopiedEnv(true);
                  setTimeout(() => setCopiedEnv(false), 2000);
                }}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md transition-colors flex items-center gap-1"
              >
                {copiedEnv ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedEnv ? 'Copied' : 'Copy .env'}</span>
              </button>
            </div>

            <div className="bg-slate-900 rounded-xl p-3.5 font-mono text-[11px] text-slate-300 overflow-x-auto">
              <pre>{envSample}</pre>
            </div>

            <div className="space-y-1 text-[11px] text-slate-600 pt-1">
              <div><strong className="text-slate-800">GEMINI_API_KEY:</strong> Injected automatically in AI Studio via Settings &gt; Secrets, or configured in production environment. Stored strictly server-side in Node.js/Express.</div>
              <div><strong className="text-slate-800">HOT_LEAD_NOTIFICATION_EMAIL:</strong> The alert email or distribution list that receives instant notifications when a score ≥ 75 lead is submitted.</div>
              <div><strong className="text-slate-800">GOOGLE_SHEETS_WEBHOOK_URL:</strong> Webhook endpoint from Google Apps Script to auto-append rows into your spreadsheet.</div>
            </div>
          </div>

          {/* Inbound Webhook Documentation */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-blue-600" />
                <span>Inbound Webhook API (<code className="font-mono text-xs">POST /api/webhook/lead</code>)</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(curlSample);
                  setCopiedCurl(true);
                  setTimeout(() => setCopiedCurl(false), 2000);
                }}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md transition-colors flex items-center gap-1"
              >
                {copiedCurl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCurl ? 'Copied' : 'Copy cURL'}</span>
              </button>
            </div>

            <p className="text-slate-600 text-[11px]">
              You can connect Typeform, Webflow forms, WordPress Gravity Forms, HubSpot, or Zapier directly to this webhook. When a lead is received, the server automatically qualifies it with Gemini and flags Hot leads for review.
            </p>

            <div className="bg-slate-900 rounded-xl p-3.5 font-mono text-[11px] text-slate-300 overflow-x-auto">
              <pre>{curlSample}</pre>
            </div>
          </div>

          {/* Security Architecture */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
              <Server className="w-4 h-4 text-slate-700" />
              <span>Full-Stack Security Architecture</span>
            </div>
            <ul className="space-y-1.5 text-slate-600 text-[11px] list-disc pl-4">
              <li><strong>Zero Frontend Key Leakage:</strong> The Gemini API key is accessed strictly in <code className="bg-slate-200/80 px-1 py-0.2 rounded font-mono text-[10px]">server.ts</code> using <code className="bg-slate-200/80 px-1 py-0.2 rounded font-mono text-[10px]">process.env.GEMINI_API_KEY</code>. It is never transmitted to the browser bundle.</li>
              <li><strong>Resilient Fallback:</strong> If API limits or missing credentials occur, the system safely falls back to a deterministic rule-based BANT qualification engine without downtime.</li>
              <li><strong>Sanitized Output:</strong> All AI outputs are parsed using strict JSON Schema validation before storage.</li>
            </ul>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
          >
            Close Guide
          </button>
        </div>

      </div>
    </div>
  );
};
