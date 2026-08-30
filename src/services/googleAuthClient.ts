/**
 * Google Workspace Client Service (Google Identity Services GIS)
 * Handles client-side token acquisition for Sheets, Drive, and Gmail APIs
 * safely keeping Google credentials and executing API calls with Bearer token authentication.
 */

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              error?: string;
              error_description?: string;
              expires_in?: number;
            }) => void;
            error_callback?: (error: any) => void;
          }) => {
            requestAccessToken: (options?: { prompt?: string }) => void;
          };
          revoke: (token: string, done: () => void) => void;
        };
      };
    };
  }
}

const STORAGE_KEY_TOKEN = 'leadpulse_google_access_token';
const STORAGE_KEY_EXPIRY = 'leadpulse_google_token_expiry';
const STORAGE_KEY_USER = 'leadpulse_google_user_info';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
].join(' ');

export interface GoogleUserInfo {
  email: string;
  name: string;
  picture?: string;
  id?: string;
}

let cachedAccessToken: string | null = null;

export function getStoredAccessToken(): string | null {
  if (cachedAccessToken) return cachedAccessToken;
  
  try {
    const token = localStorage.getItem(STORAGE_KEY_TOKEN);
    const expiry = localStorage.getItem(STORAGE_KEY_EXPIRY);
    if (token && expiry) {
      if (Date.now() < parseInt(expiry, 10)) {
        cachedAccessToken = token;
        return token;
      } else {
        clearStoredGoogleAuth();
      }
    }
  } catch (e) {
    console.warn('Error reading stored Google token:', e);
  }
  return null;
}

export function getStoredGoogleUser(): GoogleUserInfo | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER);
    if (raw) {
      return JSON.parse(raw) as GoogleUserInfo;
    }
  } catch (e) {
    console.warn('Error reading stored Google user:', e);
  }
  return null;
}

export function setStoredGoogleAuth(token: string, expiresInSec: number, user?: GoogleUserInfo) {
  cachedAccessToken = token;
  const expiryTime = Date.now() + (expiresInSec - 60) * 1000;
  localStorage.setItem(STORAGE_KEY_TOKEN, token);
  localStorage.setItem(STORAGE_KEY_EXPIRY, expiryTime.toString());
  if (user) {
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
  }
}

export function clearStoredGoogleAuth() {
  cachedAccessToken = null;
  localStorage.removeItem(STORAGE_KEY_TOKEN);
  localStorage.removeItem(STORAGE_KEY_EXPIRY);
  localStorage.removeItem(STORAGE_KEY_USER);
}

import firebaseConfig from '../../firebase-applet-config.json';

/**
 * Fetch OAuth Client ID from server or fallback to applet configuration
 */
export async function fetchOAuthClientId(): Promise<string> {
  try {
    const res = await fetch('/api/oauth/client-id');
    if (res.ok) {
      const data = await res.json();
      if (data.clientId) return data.clientId;
    }
  } catch (err) {
    console.warn('Server OAuth endpoint query failed, checking client configuration:', err);
  }

  // Fallback to configured oAuthClientId from project credentials
  if (firebaseConfig && (firebaseConfig as any).oAuthClientId) {
    return (firebaseConfig as any).oAuthClientId;
  }

  throw new Error('Google OAuth Client ID is not configured on server or in firebase-applet-config.json');
}

/**
 * Request Google Workspace Token via Google Identity Services popup
 */
export function requestGoogleWorkspaceAuth(clientId: string): Promise<{ token: string; userInfo: GoogleUserInfo }> {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      return reject(new Error('Google Identity Services script not yet loaded. Please refresh.'));
    }

    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: WORKSPACE_SCOPES,
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            return reject(new Error(tokenResponse.error_description || tokenResponse.error));
          }
          if (!tokenResponse.access_token) {
            return reject(new Error('No access token returned from Google'));
          }

          const token = tokenResponse.access_token;
          const expiresIn = tokenResponse.expires_in || 3600;

          // Fetch user profile information using the token
          try {
            const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
              headers: { Authorization: `Bearer ${token}` }
            });
            const userInfo: GoogleUserInfo = userRes.ok ? await userRes.json() : { email: 'user@google.com', name: 'Google Workspace User' };
            setStoredGoogleAuth(token, expiresIn, userInfo);
            resolve({ token, userInfo });
          } catch (profileErr) {
            const fallbackUser = { email: 'workspace@user.com', name: 'Google Workspace User' };
            setStoredGoogleAuth(token, expiresIn, fallbackUser);
            resolve({ token, userInfo: fallbackUser });
          }
        },
        error_callback: (err) => {
          reject(new Error(err?.message || 'Google OAuth prompt closed or failed'));
        }
      });

      tokenClient.requestAccessToken({ prompt: '' });
    } catch (err: any) {
      reject(err);
    }
  });
}
