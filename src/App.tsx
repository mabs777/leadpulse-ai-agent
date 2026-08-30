import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Flame, 
  Sparkles, 
  AlertCircle, 
  FileSpreadsheet, 
  RefreshCw, 
  Search, 
  ShieldAlert, 
  ArrowRight, 
  TrendingUp, 
  Inbox,
  UserCheck,
  Lock,
  Database
} from 'lucide-react';
import { 
  Lead, 
  LeadFilterState, 
  NotificationSettings, 
  LeadClassification, 
  ApprovalStatus 
} from './types';
import { Navbar } from './components/Navbar';
import { StatsBar } from './components/StatsBar';
import { LeadFilters } from './components/LeadFilters';
import { LeadCard } from './components/LeadCard';
import { LeadTable } from './components/LeadTable';
import { LeadIntakeModal } from './components/LeadIntakeModal';
import { LeadReviewModal } from './components/LeadReviewModal';
import { HotLeadAlertModal } from './components/HotLeadAlertModal';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';
import { SetupGuideModal } from './components/SetupGuideModal';
import { HotLeadBanner } from './components/HotLeadBanner';
import { exportLeadsToCsv } from './utils/exportCsv';
import { useAuth } from './context/AuthContext';
import { 
  subscribeToUserLeads, 
  deleteLeadDocument, 
  updateLeadDocument, 
  resetUserLeadsToSample 
} from './services/firestoreService';
import { INITIAL_SAMPLE_LEADS } from './data/sampleLeads';

export default function App() {
  const { user, profile, loading: authLoading, updateNotificationSettings, updateSheetsWebhookUrl } = useAuth();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  // Modals & Drawers
  const [isIntakeOpen, setIsIntakeOpen] = useState(false);
  const [isSheetsOpen, setIsSheetsOpen] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [hotLeadBanner, setHotLeadBanner] = useState<Lead | null>(null);

  // View & Filters
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [filterState, setFilterState] = useState<LeadFilterState>({
    classification: 'All',
    approvalStatus: 'All',
    searchQuery: '',
    sortBy: 'score-desc',
    buyingIntent: 'All'
  });

  // Real-time Firestore subscription for the current user
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      // Fallback if no user is signed in yet
      setIsLoading(false);
      setLeads(INITIAL_SAMPLE_LEADS);
      return;
    }

    setIsLoading(true);
    setDbError(null);

    const unsubscribe = subscribeToUserLeads(
      user.uid,
      (fetchedLeads) => {
        setLeads(fetchedLeads);
        setIsLoading(false);

        // Detect if there's an unaddressed Hot lead pending approval for the banner
        const pendingHot = fetchedLeads.find(
          (l) => l.classification === 'Hot' && l.approvalStatus === 'Pending Approval'
        );
        if (pendingHot) {
          setHotLeadBanner(pendingHot);
        }
      },
      (error) => {
        console.error('Firestore subscription error:', error);
        setDbError('Could not sync with Firestore database. Displaying local data.');
        setIsLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [user, authLoading]);

  // Keep selected lead in sync with real-time leads update
  useEffect(() => {
    if (selectedLead) {
      const refreshed = leads.find((l) => l.id === selectedLead.id);
      if (refreshed && refreshed !== selectedLead) {
        setSelectedLead(refreshed);
      }
    }
  }, [leads, selectedLead]);

  // Reset Demo Leads in Firestore
  const handleResetDemo = async () => {
    if (!user) return;
    try {
      setIsResetting(true);
      await resetUserLeadsToSample(user.uid);
      const pendingHot = INITIAL_SAMPLE_LEADS.find(
        (l) => l.classification === 'Hot' && l.approvalStatus === 'Pending Approval'
      );
      if (pendingHot) setHotLeadBanner(pendingHot);
    } catch (err: any) {
      console.error('Failed to reset demo leads:', err);
      setDbError(err.message || 'Failed to reset demo leads.');
    } finally {
      setIsResetting(false);
    }
  };

  // Handle newly created lead
  const handleLeadCreated = (newLead: Lead) => {
    if (newLead.classification === 'Hot' || newLead.score >= (profile?.notificationSettings?.thresholdScore || 75)) {
      setHotLeadBanner(newLead);
    }
    // Automatically open the review workspace for human approval
    setSelectedLead(newLead);
  };

  // Handle updating a lead
  const handleUpdateLead = async (updatedLead: Lead) => {
    setSelectedLead(updatedLead);
    if (hotLeadBanner?.id === updatedLead.id && updatedLead.approvalStatus !== 'Pending Approval') {
      setHotLeadBanner(null);
    }
  };

  // Handle deleting a lead
  const handleDeleteLead = async (leadId: string) => {
    if (!user) return;
    try {
      await deleteLeadDocument(user.uid, leadId);
      if (selectedLead?.id === leadId) setSelectedLead(null);
      if (hotLeadBanner?.id === leadId) setHotLeadBanner(null);
    } catch (err: any) {
      console.error('Failed to delete lead:', err);
      alert('Error deleting lead: ' + err.message);
    }
  };

  // Sync lead to Sheets & update Firestore flag
  const handleSyncLeadToSheets = async (leadId: string) => {
    if (!user) return;
    try {
      const targetLead = leads.find((l) => l.id === leadId);
      if (targetLead) {
        await updateLeadDocument(
          user.uid,
          leadId,
          { googleSheetsSynced: true },
          {
            type: 'synced',
            description: 'Lead synced with external Google Sheet destination',
            actor: user.displayName || user.email || 'Sales Rep'
          }
        );
      }
    } catch (err: any) {
      console.error('Failed to sync lead to sheets', err);
    }
  };

  // Save Notification Settings to Firestore profile
  const handleSaveNotificationSettings = async (settings: NotificationSettings) => {
    try {
      await updateNotificationSettings(settings);
    } catch (err: any) {
      console.error('Failed to update notification settings', err);
    }
  };

  // Filtered and Sorted Leads
  const filteredLeads = useMemo(() => {
    return leads
      .filter((lead) => {
        // Classification filter
        if (filterState.classification !== 'All' && lead.classification !== filterState.classification) {
          return false;
        }
        // Approval Status filter
        if (filterState.approvalStatus !== 'All' && lead.approvalStatus !== filterState.approvalStatus) {
          return false;
        }
        // Buying Intent filter
        if (filterState.buyingIntent !== 'All' && lead.buyingIntent !== filterState.buyingIntent) {
          return false;
        }
        // Search query
        if (filterState.searchQuery.trim()) {
          const query = filterState.searchQuery.toLowerCase();
          const matchName = (lead.name || '').toLowerCase().includes(query);
          const matchCompany = (lead.company || '').toLowerCase().includes(query);
          const matchEmail = (lead.email || '').toLowerCase().includes(query);
          const matchService = (lead.serviceInterested || '').toLowerCase().includes(query);
          const matchSummary = (lead.qualificationSummary || '').toLowerCase().includes(query);
          return matchName || matchCompany || matchEmail || matchService || matchSummary;
        }
        return true;
      })
      .sort((a, b) => {
        if (filterState.sortBy === 'score-desc') return (b.score || 0) - (a.score || 0);
        if (filterState.sortBy === 'score-asc') return (a.score || 0) - (b.score || 0);
        if (filterState.sortBy === 'date-desc') return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        if (filterState.sortBy === 'date-asc') return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
        if (filterState.sortBy === 'budget') return (b.budget || '').localeCompare(a.budget || '');
        return 0;
      });
  }, [leads, filterState]);

  const handleExportCsv = () => {
    exportLeadsToCsv(filteredLeads);
  };

  const currentNotificationSettings: NotificationSettings = profile?.notificationSettings || {
    enabled: true,
    recipientEmail: user?.email || 'sales-team@company.com',
    notifyOnHotOnly: true,
    thresholdScore: 75
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans flex flex-col selection:bg-orange-500 selection:text-white">
      
      {/* Top Navigation */}
      <Navbar
        leads={leads}
        onOpenIntake={() => setIsIntakeOpen(true)}
        onOpenSheets={() => setIsSheetsOpen(true)}
        onOpenAlerts={() => setIsAlertsOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        onResetDemo={handleResetDemo}
        isResetting={isResetting}
      />

      {/* Main Container */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1">
        
        {/* Real-time DB sync alert banner if error occurs */}
        {dbError && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{dbError}</span>
            </div>
            <button
              onClick={() => setDbError(null)}
              className="text-amber-800 hover:text-amber-950 font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Hot Lead Alert Banner */}
        <HotLeadBanner
          hotLead={hotLeadBanner}
          onReviewLead={(l) => {
            setSelectedLead(l);
            setHotLeadBanner(null);
          }}
          onDismiss={() => setHotLeadBanner(null)}
        />

        {/* Stats Summary Bar */}
        <StatsBar
          leads={leads}
          onSelectFilterClassification={(classification) =>
            setFilterState((prev) => ({ ...prev, classification, approvalStatus: 'All' }))
          }
          onSelectPendingApproval={() =>
            setFilterState((prev) => ({ ...prev, approvalStatus: 'Pending Approval', classification: 'All' }))
          }
        />

        {/* Filters, Search, Sort & Export Bar */}
        <LeadFilters
          filterState={filterState}
          onFilterChange={(updates) => setFilterState((prev) => ({ ...prev, ...updates }))}
          onExportCsv={handleExportCsv}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          filteredCount={filteredLeads.length}
          totalCount={leads.length}
        />

        {/* Lead List Display */}
        {isLoading ? (
          <div className="py-20 text-center bg-white rounded-2xl border border-slate-200 shadow-xs">
            <RefreshCw className="w-8 h-8 text-orange-500 animate-spin mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 font-['Space_Grotesk'] text-base">
              Connecting to Firestore Database...
            </h3>
            <p className="text-xs text-slate-400 mt-1">Loading your secured real-time leads</p>
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
              <Inbox className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 font-['Space_Grotesk'] text-base">
              No Leads Found
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              No leads match your current search or filter criteria. Clear filters or ingest a new inquiry to see it qualified.
            </p>
            <div className="flex items-center justify-center gap-3 mt-4">
              <button
                onClick={() =>
                  setFilterState({
                    classification: 'All',
                    approvalStatus: 'All',
                    searchQuery: '',
                    sortBy: 'score-desc',
                    buyingIntent: 'All'
                  })
                }
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Clear Filters
              </button>
              <button
                onClick={() => setIsIntakeOpen(true)}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-lg shadow-xs transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ingest New Lead</span>
              </button>
            </div>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLeads.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                onSelectLead={(l) => setSelectedLead(l)}
                onSyncLeadToSheets={handleSyncLeadToSheets}
              />
            ))}
          </div>
        ) : (
          <LeadTable
            leads={filteredLeads}
            onSelectLead={(l) => setSelectedLead(l)}
            onSyncLeadToSheets={handleSyncLeadToSheets}
            onDeleteLead={handleDeleteLead}
          />
        )}

      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white/80 backdrop-blur-xs py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800 font-['Space_Grotesk']">LeadPulse AI</span>
            <span>•</span>
            <span>Production Firestore Architecture & Human-in-the-Loop Follow-Up</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Real-time multi-tenant database. AI scores commercial signals; human sales reps review and approve communications.
          </p>
        </div>
      </footer>

      {/* Modals */}
      <LeadIntakeModal
        isOpen={isIntakeOpen}
        onClose={() => setIsIntakeOpen(false)}
        onLeadCreated={handleLeadCreated}
      />

      <LeadReviewModal
        lead={selectedLead}
        isOpen={Boolean(selectedLead)}
        onClose={() => setSelectedLead(null)}
        onUpdateLead={handleUpdateLead}
        onSyncLeadToSheets={handleSyncLeadToSheets}
        onDeleteLead={handleDeleteLead}
      />

      <HotLeadAlertModal
        isOpen={isAlertsOpen}
        onClose={() => setIsAlertsOpen(false)}
        settings={currentNotificationSettings}
        onSaveSettings={handleSaveNotificationSettings}
        leads={leads}
      />

      <GoogleSheetsModal
        isOpen={isSheetsOpen}
        onClose={() => setIsSheetsOpen(false)}
        leads={leads}
        onSyncComplete={() => {
          leads.forEach((l) => handleSyncLeadToSheets(l.id));
        }}
      />

      <SetupGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

    </div>
  );
}
