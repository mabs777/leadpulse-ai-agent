import React, { useState } from 'react';
import { 
  Flame, 
  Sparkles, 
  Plus, 
  FileSpreadsheet, 
  Bell, 
  HelpCircle, 
  RefreshCw,
  Clock,
  CheckCircle2,
  User,
  Shield,
  LogIn
} from 'lucide-react';
import { Lead } from '../types';
import { useAuth } from '../context/AuthContext';
import { AuthModal } from './AuthModal';

interface NavbarProps {
  leads: Lead[];
  onOpenIntake: () => void;
  onOpenSheets: () => void;
  onOpenAlerts: () => void;
  onOpenGuide: () => void;
  onResetDemo: () => void;
  isResetting: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  leads,
  onOpenIntake,
  onOpenSheets,
  onOpenAlerts,
  onOpenGuide,
  onResetDemo,
  isResetting
}) => {
  const { user } = useAuth();
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const hotCount = leads.filter(l => l.classification === 'Hot').length;
  const pendingCount = leads.filter(l => l.approvalStatus === 'Pending Approval').length;

  return (
    <>
      <header className="sticky top-0 z-30 bg-slate-900 border-b border-slate-800 text-white backdrop-blur-md bg-opacity-95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            
            {/* Logo & Brand */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500 via-orange-500 to-amber-400 flex items-center justify-center shadow-lg shadow-orange-500/20">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-lg tracking-tight text-white font-['Space_Grotesk']">LeadPulse</span>
                  <span className="text-xs px-2 py-0.5 font-semibold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    AI Qualification
                  </span>
                </div>
                <p className="text-xs text-slate-400 hidden sm:block">
                  SMB Intake, BANT Intelligence & Human-in-the-Loop Follow-Up
                </p>
              </div>
            </div>

            {/* Quick status pill counters */}
            <div className="hidden md:flex items-center gap-3 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60 text-xs">
              <div className="flex items-center gap-1.5 text-rose-400 font-medium">
                <Flame className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
                <span>{hotCount} Hot Leads</span>
              </div>
              <div className="w-1 h-3 bg-slate-700 rounded" />
              <div className="flex items-center gap-1.5 text-amber-300 font-medium">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>{pendingCount} Need Review</span>
              </div>
              <div className="w-1 h-3 bg-slate-700 rounded" />
              <div className="flex items-center gap-1 text-slate-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Firestore Sync Active</span>
              </div>
            </div>

            {/* Action buttons & User Session */}
            <div className="flex items-center gap-2">
              <button
                id="nav-sheets-btn"
                onClick={onOpenSheets}
                className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5"
                title="Google Sheets Integration Architecture"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Google Sheets</span>
              </button>

              <button
                id="nav-alerts-btn"
                onClick={onOpenAlerts}
                className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 relative"
                title="Hot Lead Notification Alerts"
              >
                <Bell className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Hot Alerts</span>
                {hotCount > 0 && (
                  <span className="w-2 h-2 bg-rose-500 rounded-full absolute -top-0.5 -right-0.5 ring-2 ring-slate-900" />
                )}
              </button>

              <button
                id="nav-guide-btn"
                onClick={onOpenGuide}
                className="px-2.5 py-2 text-xs font-medium text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800 border border-slate-700/60 rounded-lg transition-colors flex items-center gap-1"
                title="Setup Guide & API Docs"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Setup</span>
              </button>

              <button
                id="nav-reset-btn"
                onClick={onResetDemo}
                disabled={isResetting}
                className="px-2.5 py-2 text-xs font-medium text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800 border border-slate-700/60 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
                title="Reset database to sample leads"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin text-orange-400' : ''}`} />
                <span className="hidden xl:inline">Reset Demo</span>
              </button>

              {/* User Account / Auth Button */}
              <button
                id="nav-auth-btn"
                onClick={() => setIsAuthOpen(true)}
                className={`px-3 py-2 text-xs font-medium border rounded-lg transition-all flex items-center gap-1.5 ${
                  user && !user.isAnonymous
                    ? 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border-slate-700'
                    : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/30'
                }`}
                title={user && !user.isAnonymous ? `Signed in as ${user.email}` : 'Sign in to save private leads'}
              >
                {user && !user.isAnonymous ? (
                  <>
                    <div className="w-4 h-4 rounded-full bg-orange-500 text-[10px] font-bold flex items-center justify-center text-white">
                      {(user.displayName?.[0] || user.email?.[0] || 'U').toUpperCase()}
                    </div>
                    <span className="hidden md:inline max-w-[100px] truncate">
                      {user.displayName || user.email?.split('@')[0]}
                    </span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-3.5 h-3.5 text-amber-400" />
                    <span className="hidden sm:inline">Sign In</span>
                  </>
                )}
              </button>

              <button
                id="nav-new-lead-btn"
                onClick={onOpenIntake}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-500 hover:to-rose-500 rounded-lg shadow-md shadow-orange-600/25 transition-all flex items-center gap-1.5 ml-1"
              >
                <Plus className="w-4 h-4" />
                <span>New Lead</span>
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />
    </>
  );
};
