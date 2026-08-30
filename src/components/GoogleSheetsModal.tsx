import React, { useState, useEffect } from 'react';
import { 
  X, 
  FileSpreadsheet, 
  Copy, 
  Check, 
  ExternalLink, 
  Send, 
  CheckCircle2, 
  Layers, 
  Code, 
  LogIn,
  Plus,
  RefreshCw,
  AlertTriangle,
  Database,
  ArrowUpRight,
  ShieldCheck,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { Lead, GoogleSpreadsheetItem, GoogleSheetsConfig } from '../types';
import { useAuth } from '../context/AuthContext';
import { 
  listUserGoogleSpreadsheets, 
  createGoogleSpreadsheet, 
  syncLeadsToGoogleSpreadsheet 
} from '../services/googleWorkspaceService';
import { updateLeadDocument } from '../services/firestoreService';

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  leads: Lead[];
  onSyncComplete: () => void;
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  isOpen,
  onClose,
  leads,
  onSyncComplete
}) => {
  if (!isOpen) return null;

  const { 
    user, 
    googleWorkspaceToken, 
    googleWorkspaceUser, 
    connectGoogleWorkspace, 
    disconnectGoogleWorkspace,
    sheetsConfig,
    updateSheetsConfig,
    isConnectingGoogle,
    googleAuthError
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'oauth' | 'manual_script'>('oauth');
  const [spreadsheets, setSpreadsheets] = useState<GoogleSpreadsheetItem[]>([]);
  const [loadingSpreadsheets, setLoadingSpreadsheets] = useState(false);
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] = useState<string>(sheetsConfig.spreadsheetId || '');
  const [newSheetTitle, setNewSheetTitle] = useState('');
  const [isCreatingSheet, setIsCreatingSheet] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    success: boolean;
    addedCount: number;
    skippedDuplicates: number;
    sheetUrl?: string;
    sheetTitle?: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Fetch user spreadsheets when token is available
  useEffect(() => {
    if (googleWorkspaceToken) {
      loadSpreadsheets(googleWorkspaceToken);
    }
  }, [googleWorkspaceToken]);

  const loadSpreadsheets = async (token: string) => {
    setLoadingSpreadsheets(true);
    setErrorMessage(null);
    try {
      const items = await listUserGoogleSpreadsheets(token);
      setSpreadsheets(items);
      if (!selectedSpreadsheetId && items.length > 0) {
        setSelectedSpreadsheetId(items[0].id);
      }
    } catch (err: any) {
      console.error('Error fetching Google Spreadsheets:', err);
      setErrorMessage(err.message || 'Failed to list spreadsheets from your Google account');
    } finally {
      setLoadingSpreadsheets(false);
    }
  };

  const handleConnectGoogle = async () => {
    setErrorMessage(null);
    try {
      const token = await connectGoogleWorkspace();
      await loadSpreadsheets(token);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to connect Google Workspace');
    }
  };

  const handleCreateNewSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleWorkspaceToken) return;
    setIsCreatingSheet(true);
    setErrorMessage(null);

    try {
      const title = newSheetTitle.trim() || `LeadPulse AI Leads - ${new Date().toLocaleDateString()}`;
      const newSheet = await createGoogleSpreadsheet(googleWorkspaceToken, title);
      
      const newSpreadsheetItem: GoogleSpreadsheetItem = {
        id: newSheet.id,
        name: newSheet.title,
        mimeType: 'application/vnd.google-apps.spreadsheet',
        modifiedTime: new Date().toISOString(),
        webViewLink: newSheet.url
      };

      setSpreadsheets((prev) => [newSpreadsheetItem, ...prev]);
      setSelectedSpreadsheetId(newSheet.id);
      setNewSheetTitle('');

      await updateSheetsConfig({
        spreadsheetId: newSheet.id,
        spreadsheetTitle: newSheet.title,
        spreadsheetUrl: newSheet.url
      });
    } catch (err: any) {
      console.error('Error creating new sheet:', err);
      setErrorMessage(err.message || 'Failed to create new spreadsheet');
    } finally {
      setIsCreatingSheet(false);
    }
  };

  const handleSelectSpreadsheet = async (sheetId: string) => {
    setSelectedSpreadsheetId(sheetId);
    const target = spreadsheets.find((s) => s.id === sheetId);
    if (target) {
      await updateSheetsConfig({
        spreadsheetId: target.id,
        spreadsheetTitle: target.name,
        spreadsheetUrl: target.webViewLink
      });
    }
  };

  const handleToggleAutoSync = async () => {
    const nextVal = !sheetsConfig.autoSyncOnIntake;
    await updateSheetsConfig({ autoSyncOnIntake: nextVal });
  };

  /**
   * Execute Google Sheets synchronization with duplicate prevention
   */
  const handleTriggerSync = async () => {
    if (!googleWorkspaceToken) {
      setErrorMessage('Please connect your Google Account first.');
      return;
    }
    if (!selectedSpreadsheetId) {
      setErrorMessage('Please select or create a Google Spreadsheet.');
      return;
    }

    setIsSyncing(true);
    setErrorMessage(null);
    setSyncFeedback(null);

    try {
      const result = await syncLeadsToGoogleSpreadsheet(
        googleWorkspaceToken,
        selectedSpreadsheetId,
        leads,
        { sheetName: sheetsConfig.sheetName || 'Qualified Leads' }
      );

      const targetSheet = spreadsheets.find((s) => s.id === selectedSpreadsheetId);
      const sheetUrl = targetSheet?.webViewLink || `https://docs.google.com/spreadsheets/d/${selectedSpreadsheetId}/edit`;
      const sheetTitle = targetSheet?.name || sheetsConfig.spreadsheetTitle || 'Google Sheet';

      // Update Firestore leads with synced flags
      if (user) {
        for (const lead of leads) {
          if (!lead.googleSheetsSynced) {
            await updateLeadDocument(user.uid, lead.id, {
              googleSheetsSynced: true,
              syncedSheetId: selectedSpreadsheetId,
              syncedSheetName: sheetTitle
            }, {
              type: 'synced',
              description: `Lead synchronized to Google Sheet: "${sheetTitle}"`,
              actor: user.displayName || user.email || 'Google Workspace Sync'
            }).catch(() => {});
          }
        }
      }

      await updateSheetsConfig({
        lastSyncedTimestamp: new Date().toISOString(),
        syncedCount: (sheetsConfig.syncedCount || 0) + result.addedCount
      });

      setSyncFeedback({
        success: true,
        addedCount: result.addedCount,
        skippedDuplicates: result.skippedDuplicateCount,
        sheetUrl,
        sheetTitle
      });

      onSyncComplete();
    } catch (err: any) {
      console.error('Google Sheets Sync Failed:', err);
      setErrorMessage(err.message || 'Failed to sync leads to Google Sheets');
    } finally {
      setIsSyncing(false);
    }
  };

  const selectedSheet = spreadsheets.find((s) => s.id === selectedSpreadsheetId);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div 
        id="google-sheets-dialog"
        className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-150 text-xs max-h-[92vh]"
      >
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold font-['Space_Grotesk'] leading-snug">
                Google Sheets Integration & Lead Sync
              </h2>
              <p className="text-xs text-slate-400">
                Direct OAuth 2.0 two-way synchronization with duplicate prevention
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

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 flex items-center gap-4 bg-slate-50/50">
          <button
            type="button"
            onClick={() => setActiveTab('oauth')}
            className={`pb-2.5 font-semibold text-xs transition-colors flex items-center gap-1.5 border-b-2 ${
              activeTab === 'oauth'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Google Account & Spreadsheets</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('manual_script')}
            className={`pb-2.5 font-semibold text-xs transition-colors flex items-center gap-1.5 border-b-2 ${
              activeTab === 'manual_script'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>Webhook / Apps Script</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-800 text-xs animate-in fade-in">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {activeTab === 'oauth' ? (
            <div className="space-y-5">
              
              {/* Account Connection Status */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center font-bold text-emerald-800 text-sm overflow-hidden">
                    {googleWorkspaceUser?.picture ? (
                      <img src={googleWorkspaceUser.picture} alt="Google" className="w-full h-full object-cover" />
                    ) : (
                      'G'
                    )}
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">
                      {googleWorkspaceToken ? 'Google Account Connected' : 'Connect Your Google Account'}
                    </span>
                    <span className="text-slate-500 text-[11px]">
                      {googleWorkspaceToken 
                        ? `Authenticated as ${googleWorkspaceUser?.email || 'Google Workspace User'}` 
                        : 'Authorize LeadPulse to read & write to your Google Sheets and dispatch approved emails via Gmail.'}
                    </span>
                  </div>
                </div>

                <div>
                  {googleWorkspaceToken ? (
                    <button
                      type="button"
                      onClick={disconnectGoogleWorkspace}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 rounded-lg transition-colors"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <button
                      type="button"
                      id="btn-connect-google-account"
                      onClick={handleConnectGoogle}
                      disabled={isConnectingGoogle}
                      className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{isConnectingGoogle ? 'Connecting...' : 'Connect Google Account'}</span>
                    </button>
                  )}
                </div>
              </div>

              {googleWorkspaceToken ? (
                <div className="space-y-4">
                  
                  {/* Select or Create Spreadsheet */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    {/* Existing Sheet Selector */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-900 text-xs block">
                          Select Existing Spreadsheet
                        </label>
                        <button
                          type="button"
                          onClick={() => loadSpreadsheets(googleWorkspaceToken)}
                          disabled={loadingSpreadsheets}
                          className="text-[11px] text-slate-500 hover:text-slate-900 flex items-center gap-1"
                        >
                          <RefreshCw className={`w-3 h-3 ${loadingSpreadsheets ? 'animate-spin' : ''}`} />
                          <span>Refresh</span>
                        </button>
                      </div>

                      <select
                        id="select-google-spreadsheet"
                        value={selectedSpreadsheetId}
                        onChange={(e) => handleSelectSpreadsheet(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                      >
                        <option value="">-- Choose a Spreadsheet --</option>
                        {spreadsheets.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>

                      {selectedSheet && (
                        <a
                          href={selectedSheet.webViewLink || `https://docs.google.com/spreadsheets/d/${selectedSheet.id}/edit`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-emerald-700 hover:underline flex items-center gap-1 font-medium pt-1"
                        >
                          <span>Open "{selectedSheet.name}" in Google Sheets</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {/* Create New Sheet Form */}
                    <form onSubmit={handleCreateNewSheet} className="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5">
                      <label className="font-bold text-slate-900 text-xs block">
                        Or Create New Google Spreadsheet
                      </label>
                      
                      <div className="flex gap-2">
                        <input
                          type="text"
                          id="input-new-sheet-title"
                          placeholder="e.g. LeadPulse Qualified Inbounds"
                          value={newSheetTitle}
                          onChange={(e) => setNewSheetTitle(e.target.value)}
                          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                        />
                        <button
                          type="submit"
                          id="btn-create-google-sheet"
                          disabled={isCreatingSheet}
                          className="px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50 shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isCreatingSheet ? 'Creating...' : 'Create'}</span>
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Automatically initializes formatted column headers and bold headers.
                      </p>
                    </form>

                  </div>

                  {/* Sync Settings & Automation */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900 text-xs block">Automatic Real-Time Sync</span>
                        <span className="text-slate-500 text-[11px]">
                          Automatically append new inbound leads directly to the selected spreadsheet upon AI qualification.
                        </span>
                      </div>
                      
                      <button
                        type="button"
                        onClick={handleToggleAutoSync}
                        className="text-slate-700 hover:text-emerald-600 transition-colors p-1"
                      >
                        {sheetsConfig.autoSyncOnIntake ? (
                          <ToggleRight className="w-7 h-7 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="w-7 h-7 text-slate-400" />
                        )}
                      </button>
                    </div>

                    <div className="pt-3 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-[11px] text-slate-600 space-y-0.5">
                        <div>
                          <strong>Selected Sheet: </strong>
                          <span className="text-slate-800">{selectedSheet?.name || sheetsConfig.spreadsheetTitle || 'None chosen'}</span>
                        </div>
                        <div>
                          <strong>Duplicate Guard: </strong>
                          <span className="text-emerald-700">Active (Checked against Lead ID & Email)</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        id="btn-sync-all-to-sheets"
                        onClick={handleTriggerSync}
                        disabled={isSyncing || !selectedSpreadsheetId}
                        className="px-5 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>{isSyncing ? 'Synchronizing Rows...' : `Sync ${leads.length} Leads to Sheet`}</span>
                      </button>
                    </div>
                  </div>

                  {/* Sync Feedback Result */}
                  {syncFeedback && (
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2 animate-in fade-in">
                      <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Synchronization Completed Successfully!</span>
                      </div>
                      
                      <div className="text-[11px] text-emerald-800 space-y-1 pl-6">
                        <p>• <strong>{syncFeedback.addedCount}</strong> new lead records appended to "{syncFeedback.sheetTitle}".</p>
                        {syncFeedback.skippedDuplicates > 0 && (
                          <p>• <strong>{syncFeedback.skippedDuplicates}</strong> duplicate records skipped automatically to prevent redundant rows.</p>
                        )}
                        {syncFeedback.sheetUrl && (
                          <a
                            href={syncFeedback.sheetUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-950 font-semibold underline pt-1"
                          >
                            <span>Open Updated Google Spreadsheet</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Connect Google Account to Get Started</h3>
                    <p className="text-slate-500 text-xs max-w-md mx-auto mt-1">
                      Authenticate with your Google Workspace or personal Gmail account to synchronize leads with custom spreadsheets and dispatch approved follow-up messages.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleConnectGoogle}
                    disabled={isConnectingGoogle}
                    className="px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-sm transition-all inline-flex items-center gap-2"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{isConnectingGoogle ? 'Connecting...' : 'Connect Google Workspace Account'}</span>
                  </button>
                </div>
              )}

            </div>
          ) : (
            /* Manual Apps Script Webhook Tab */
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 text-[11px] leading-relaxed">
                If you prefer webhook ingestion directly into custom internal pipelines, you can also paste this Google Apps Script code into your spreadsheet:
              </div>

              <div className="bg-slate-900 rounded-xl p-3.5 font-mono text-[11px] text-slate-300 overflow-x-auto max-h-48 scrollbar-thin">
                <pre>{`function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var payload = JSON.parse(e.postData.contents);
  var leads = Array.isArray(payload.leads) ? payload.leads : [payload];
  leads.forEach(function(l) {
    sheet.appendRow([l.createdAt, l.id, l.name, l.company, l.email, l.phone, l.serviceInterested, l.budget, l.score, l.classification, l.approvalStatus]);
  });
  return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
}`}</pre>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var payload = JSON.parse(e.postData.contents);
  var leads = Array.isArray(payload.leads) ? payload.leads : [payload];
  leads.forEach(function(l) {
    sheet.appendRow([l.createdAt, l.id, l.name, l.company, l.email, l.phone, l.serviceInterested, l.budget, l.score, l.classification, l.approvalStatus]);
  });
  return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
}`);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 2000);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md transition-colors flex items-center gap-1"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                  <span>{copiedCode ? 'Copied!' : 'Copy Apps Script'}</span>
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Tokens are managed securely on client & server headers.</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors text-xs"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
