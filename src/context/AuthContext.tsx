import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  auth, 
  onAuthStateChanged, 
  signInWithPopup, 
  googleProvider, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInAnonymously,
  signOut, 
  updateProfile,
  User 
} from '../lib/firebase';
import { 
  getUserProfileDoc, 
  saveUserProfileDoc, 
  fetchUserLeads, 
  seedUserSampleLeads 
} from '../services/firestoreService';
import { 
  UserProfile, 
  NotificationSettings, 
  GoogleSheetsConfig, 
  GoogleWorkspaceAccount 
} from '../types';
import { 
  getStoredAccessToken, 
  getStoredGoogleUser, 
  setStoredGoogleAuth, 
  clearStoredGoogleAuth, 
  fetchOAuthClientId, 
  requestGoogleWorkspaceAuth 
} from '../services/googleAuthClient';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  userProfile: UserProfile | null;
  notificationSettings: NotificationSettings;
  sheetsConfig: GoogleSheetsConfig;
  googleWorkspaceToken: string | null;
  googleWorkspaceUser: { email: string; name: string; picture?: string } | null;
  isConnectingGoogle: boolean;
  googleAuthError: string | null;
  updateNotificationSettings: (settings: NotificationSettings) => Promise<void>;
  updateSheetsConfig: (config: Partial<GoogleSheetsConfig>) => Promise<void>;
  connectGoogleWorkspace: () => Promise<string>;
  disconnectGoogleWorkspace: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, displayName?: string) => Promise<void>;
  signInGuest: () => Promise<void>;
  logout: () => Promise<void>;
  authError: string | null;
  setAuthError: (err: string | null) => void;
}

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  enabled: true,
  recipientEmail: 'sales-team@company.com',
  notifyOnHotOnly: true,
  thresholdScore: 75
};

const DEFAULT_SHEETS_CONFIG: GoogleSheetsConfig = {
  sheetName: 'Qualified Leads',
  autoSyncOnIntake: false,
  syncedCount: 0
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(DEFAULT_NOTIFICATIONS);
  const [sheetsConfig, setSheetsConfig] = useState<GoogleSheetsConfig>(DEFAULT_SHEETS_CONFIG);
  const [authError, setAuthError] = useState<string | null>(null);

  // Google Workspace Token & Account State
  const [googleWorkspaceToken, setGoogleWorkspaceToken] = useState<string | null>(getStoredAccessToken());
  const [googleWorkspaceUser, setGoogleWorkspaceUser] = useState<{ email: string; name: string; picture?: string } | null>(getStoredGoogleUser());
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);

  // Sync profile data when auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          let profile = await getUserProfileDoc(currentUser.uid);
          if (!profile) {
            profile = {
              uid: currentUser.uid,
              email: currentUser.email || 'guest@leadpulse.local',
              displayName: currentUser.displayName || (currentUser.isAnonymous ? 'Guest Representative' : 'Sales Lead Specialist'),
              photoURL: currentUser.photoURL || undefined,
              createdAt: new Date().toISOString(),
              notificationSettings: {
                ...DEFAULT_NOTIFICATIONS,
                recipientEmail: currentUser.email || 'sales-team@company.com'
              },
              sheetsConfig: DEFAULT_SHEETS_CONFIG
            };
            await saveUserProfileDoc(currentUser.uid, profile);

            const existingLeads = await fetchUserLeads(currentUser.uid);
            if (existingLeads.length === 0) {
              await seedUserSampleLeads(currentUser.uid);
            }
          }

          setUserProfile(profile);
          if (profile.notificationSettings) {
            setNotificationSettings(profile.notificationSettings);
          }
          if (profile.sheetsConfig) {
            setSheetsConfig(profile.sheetsConfig);
          }
          if (profile.googleAccount?.connected && profile.googleAccount.email) {
            setGoogleWorkspaceUser({
              email: profile.googleAccount.email,
              name: profile.googleAccount.name || 'Google Workspace User',
              picture: profile.googleAccount.picture
            });
          }
        } catch (err: any) {
          console.error('Error synchronizing user profile from Firestore:', err);
        }
      } else {
        setUserProfile(null);
        try {
          await signInAnonymously(auth);
        } catch (anonErr) {
          console.warn('Anonymous sign-in skipped or restricted:', anonErr);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const updateNotificationSettingsState = async (newSettings: NotificationSettings) => {
    setNotificationSettings(newSettings);
    if (user) {
      await saveUserProfileDoc(user.uid, {
        notificationSettings: newSettings
      });
    }
  };

  const updateSheetsConfigState = async (configUpdates: Partial<GoogleSheetsConfig>) => {
    const merged = { ...sheetsConfig, ...configUpdates };
    setSheetsConfig(merged);
    if (user) {
      await saveUserProfileDoc(user.uid, {
        sheetsConfig: merged
      });
    }
  };

  /**
   * Connect Google Workspace account (OAuth client popup)
   */
  const connectGoogleWorkspace = async (): Promise<string> => {
    setIsConnectingGoogle(true);
    setGoogleAuthError(null);
    try {
      const clientId = await fetchOAuthClientId();
      const authResult = await requestGoogleWorkspaceAuth(clientId);
      
      setGoogleWorkspaceToken(authResult.token);
      setGoogleWorkspaceUser(authResult.userInfo);

      if (user) {
        const googleAccountDoc: GoogleWorkspaceAccount = {
          connected: true,
          email: authResult.userInfo.email,
          name: authResult.userInfo.name,
          picture: authResult.userInfo.picture,
          connectedAt: new Date().toISOString()
        };
        await saveUserProfileDoc(user.uid, {
          googleAccount: googleAccountDoc
        });
      }

      setIsConnectingGoogle(false);
      return authResult.token;
    } catch (err: any) {
      console.error('Error connecting Google Workspace account:', err);
      setGoogleAuthError(err.message || 'Failed to connect Google account');
      setIsConnectingGoogle(false);
      throw err;
    }
  };

  /**
   * Disconnect Google Workspace
   */
  const disconnectGoogleWorkspace = async () => {
    clearStoredGoogleAuth();
    setGoogleWorkspaceToken(null);
    setGoogleWorkspaceUser(null);
    if (user) {
      await saveUserProfileDoc(user.uid, {
        googleAccount: {
          connected: false
        }
      });
    }
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error('Google sign-in error:', err);
      setAuthError(err.message || 'Failed to authenticate with Google');
      throw err;
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (err: any) {
      console.error('Email sign-in error:', err);
      setAuthError(err.message || 'Invalid email or password');
      throw err;
    }
  };

  const signUpWithEmail = async (email: string, pass: string, displayName?: string) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      if (displayName && cred.user) {
        await updateProfile(cred.user, { displayName });
      }
    } catch (err: any) {
      console.error('Sign-up error:', err);
      setAuthError(err.message || 'Failed to create account');
      throw err;
    }
  };

  const signInGuest = async () => {
    setAuthError(null);
    try {
      await signInAnonymously(auth);
    } catch (err: any) {
      console.error('Guest sign-in error:', err);
      setAuthError(err.message || 'Failed to start guest session');
      throw err;
    }
  };

  const logout = async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      clearStoredGoogleAuth();
      setGoogleWorkspaceToken(null);
      setGoogleWorkspaceUser(null);
    } catch (err: any) {
      console.error('Sign-out error:', err);
      throw err;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        userProfile,
        notificationSettings,
        sheetsConfig,
        googleWorkspaceToken,
        googleWorkspaceUser,
        isConnectingGoogle,
        googleAuthError,
        updateNotificationSettings: updateNotificationSettingsState,
        updateSheetsConfig: updateSheetsConfigState,
        connectGoogleWorkspace,
        disconnectGoogleWorkspace,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signInGuest,
        logout,
        authError,
        setAuthError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
