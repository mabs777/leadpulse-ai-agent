export type LeadClassification = 'Hot' | 'Warm' | 'Cold';
export type BuyingIntent = 'High' | 'Medium' | 'Low' | 'Exploratory';
export type ApprovalStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Sent' | 'Declined';

export interface LeadIntakeInput {
  name: string;
  email: string;
  phone: string;
  company: string;
  serviceInterested: string;
  budget: string;
  timeline: string;
  message: string;
}

export interface PersonalizedEmailDraft {
  subject: string;
  body: string;
  suggestedSendWithin: string;
}

export interface AIQualificationResult {
  score: number; // 0 to 100
  classification: LeadClassification;
  qualificationSummary: string;
  buyingIntent: BuyingIntent;
  intentSignals: string[];
  riskSignals: string[];
  recommendedNextAction: string;
  personalizedEmail: PersonalizedEmailDraft;
}

export interface LeadActivityItem {
  id: string;
  timestamp: string;
  type: 'created' | 'analyzed' | 'approved' | 'sent' | 'edited' | 'synced' | 'declined' | 'note_added' | 'email_failed';
  description: string;
  actor?: string;
}

export interface LeadEmailDeliveryStatus {
  sent: boolean;
  timestamp?: string;
  messageId?: string;
  senderEmail?: string;
  recipientEmail?: string;
  error?: string;
}

export interface Lead extends LeadIntakeInput, AIQualificationResult {
  id: string;
  userId?: string;
  createdAt: string;
  updatedAt?: string;
  approvalStatus: ApprovalStatus;
  approvedEmailContent?: {
    subject: string;
    body: string;
    approvedAt?: string;
    sentAt?: string;
    approvedBy?: string;
  };
  emailDelivery?: LeadEmailDeliveryStatus;
  hotLeadAlertSent: boolean;
  googleSheetsSynced: boolean;
  syncedSheetId?: string;
  syncedSheetName?: string;
  notes?: string;
  activityHistory?: LeadActivityItem[];
}

export interface LeadFilterState {
  classification: 'All' | LeadClassification;
  approvalStatus: 'All' | ApprovalStatus;
  searchQuery: string;
  sortBy: 'score-desc' | 'score-asc' | 'date-desc' | 'date-asc' | 'budget';
  buyingIntent: 'All' | BuyingIntent;
}

export interface NotificationSettings {
  enabled: boolean;
  recipientEmail: string;
  notifyOnHotOnly: boolean;
  thresholdScore: number;
  lastDispatchedAlert?: {
    leadId: string;
    leadName: string;
    company: string;
    score: number;
    timestamp: string;
  };
}

export interface GoogleSheetsConfig {
  spreadsheetId?: string;
  spreadsheetTitle?: string;
  spreadsheetUrl?: string;
  sheetName: string;
  autoSyncOnIntake: boolean;
  lastSyncedTimestamp?: string;
  syncedCount: number;
  webhookUrl?: string;
}

export interface GoogleWorkspaceAccount {
  connected: boolean;
  email?: string;
  name?: string;
  picture?: string;
  scopes?: string[];
  connectedAt?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  createdAt?: string;
  notificationSettings?: NotificationSettings;
  sheetsConfig?: GoogleSheetsConfig;
  googleAccount?: GoogleWorkspaceAccount;
}

export interface GoogleSpreadsheetItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}
