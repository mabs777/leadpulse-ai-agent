import React, { useState } from 'react';
import { 
  X, 
  Flame, 
  Bell, 
  Mail, 
  CheckCircle2, 
  Send, 
  AlertCircle, 
  Sliders,
  Sparkles
} from 'lucide-react';
import { NotificationSettings, Lead } from '../types';

interface HotLeadAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: NotificationSettings;
  onSaveSettings: (newSettings: NotificationSettings) => void;
  leads: Lead[];
}

export const HotLeadAlertModal: React.FC<HotLeadAlertModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  leads
}) => {
  if (!isOpen) return null;

  const [email, setEmail] = useState(settings.recipientEmail || 'sales-team@company.com');
  const [notifyOnHotOnly, setNotifyOnHotOnly] = useState(settings.notifyOnHotOnly);
  const [thresholdScore, setThresholdScore] = useState(settings.thresholdScore || 75);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<any | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      recipientEmail: email,
      notifyOnHotOnly,
      thresholdScore
    });
    setSaveMessage('Notification preferences saved.');
    setTimeout(() => setSaveMessage(null), 2500);
  };

  const handleSendTestAlert = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const hotLead = leads.find(l => l.classification === 'Hot') || leads[0];
      const res = await fetch('/api/notifications/test-hot-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail: email,
          leadId: hotLead?.id
        })
      });
      const data = await res.json();
      setTestResult(data);
    } catch (err: any) {
      console.error('Test notification failed', err);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div 
        id="hot-lead-alert-dialog"
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-150 text-xs"
      >
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-600 to-orange-500 flex items-center justify-center">
              <Flame className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold font-['Space_Grotesk'] leading-snug">
                Hot Lead Email Notification Alerts
              </h2>
              <p className="text-xs text-slate-400">
                Instant rep notification whenever a high-intent (Score ≥ {thresholdScore}) lead arrives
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

        {saveMessage && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{saveMessage}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="p-6 space-y-4">
          
          {/* Recipient Email */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Sales Alert Recipient Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sales-team@yourcompany.com"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Can be mapped to a sales rep inbox, a shared distribution list, or an on-call Slack email bridge.
            </p>
          </div>

          {/* Threshold slider */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-slate-700">
                Hot Lead Score Threshold
              </label>
              <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                Score ≥ {thresholdScore}/100
              </span>
            </div>
            <input
              type="range"
              min="50"
              max="95"
              step="5"
              value={thresholdScore}
              onChange={(e) => setThresholdScore(Number(e.target.value))}
              className="w-full accent-rose-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
              <span>Warm (50)</span>
              <span>Default Hot (75)</span>
              <span>Ultra-Qualified (95)</span>
            </div>
          </div>

          {/* Checkboxes */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyOnHotOnly}
                onChange={(e) => setNotifyOnHotOnly(e.target.checked)}
                className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
              <span className="text-slate-700 font-medium">
                Only trigger alerts for Hot leads (suppresses low-intent & cold inquiries)
              </span>
            </label>
          </div>

          {/* Test Alert Action */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800 block">Test Notification Dispatch</span>
                <span className="text-slate-500 text-[11px]">Send a test payload for the highest scoring lead</span>
              </div>
              <button
                type="button"
                id="btn-test-hot-alert"
                onClick={handleSendTestAlert}
                disabled={isTesting}
                className="px-3 py-1.5 font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg shadow-2xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5 text-rose-500" />
                <span>{isTesting ? 'Sending...' : 'Send Test Alert'}</span>
              </button>
            </div>

            {testResult && (
              <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1.5 mt-2 animate-in fade-in">
                <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Test Notification Dispatched to {testResult.dispatchedTo}</span>
                </div>
                <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded border border-slate-100 font-mono">
                  <strong className="block text-slate-800 mb-1">{testResult.emailPayload.subject}</strong>
                  <pre className="whitespace-pre-wrap font-sans text-slate-600 text-[11px] leading-relaxed">
                    {testResult.emailPayload.bodyPreview}
                  </pre>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 rounded-lg transition-colors"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-sm transition-colors"
            >
              Save Preferences
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
