/**
 * Google Workspace Service
 * Handles Sheets creation, listing, duplicate-checked row syncing, and Gmail dispatching
 * via Google REST APIs using the authenticated Bearer token.
 */

import { Lead, GoogleSpreadsheetItem } from '../types';

export const SHEETS_HEADER_ROW = [
  'Lead ID',
  'Date Ingested',
  'Full Name',
  'Company',
  'Email',
  'Phone',
  'Service Interested',
  'Budget',
  'Timeline',
  'Score (0-100)',
  'Classification',
  'Buying Intent',
  'Approval Status',
  'Email Sent',
  'AI Qualification Summary',
  'Recommended Next Action',
  'Personalized Email Subject',
  'Personalized Email Body',
  'Internal Notes'
];

/**
 * Format a Lead record into an array matching SHEETS_HEADER_ROW
 */
export function formatLeadToSheetRow(lead: Lead): (string | number)[] {
  const isSent = lead.approvalStatus === 'Sent' || Boolean(lead.approvedEmailContent?.sentAt);
  const emailSubject = lead.approvedEmailContent?.subject || lead.personalizedEmail?.subject || '';
  const emailBody = lead.approvedEmailContent?.body || lead.personalizedEmail?.body || '';

  return [
    lead.id || '',
    lead.createdAt ? new Date(lead.createdAt).toISOString() : new Date().toISOString(),
    lead.name || '',
    lead.company || '',
    lead.email || '',
    lead.phone || '',
    lead.serviceInterested || '',
    lead.budget || '',
    lead.timeline || '',
    lead.score || 0,
    lead.classification || '',
    lead.buyingIntent || '',
    lead.approvalStatus || 'Pending Approval',
    isSent ? 'Yes' : 'No',
    lead.qualificationSummary || '',
    lead.recommendedNextAction || '',
    emailSubject,
    emailBody,
    lead.notes || ''
  ];
}

/**
 * Search user's Google Drive for existing spreadsheets
 */
export async function listUserGoogleSpreadsheets(token: string): Promise<GoogleSpreadsheetItem[]> {
  const queryParam = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${queryParam}&fields=files(id,name,mimeType,modifiedTime,webViewLink)&pageSize=25&orderBy=modifiedTime desc`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Failed to list spreadsheets (Status ${response.status})`);
  }

  const data = await response.json();
  return (data.files || []).map((file: any) => ({
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    modifiedTime: file.modifiedTime,
    webViewLink: file.webViewLink || `https://docs.google.com/spreadsheets/d/${file.id}/edit`
  }));
}

/**
 * Create a new Google Spreadsheet with structured headers and styling
 */
export async function createGoogleSpreadsheet(token: string, title: string): Promise<{ id: string; url: string; title: string }> {
  const createUrl = 'https://sheets.googleapis.com/v4/spreadsheets';
  const payload = {
    properties: {
      title: title || `LeadPulse AI Leads - ${new Date().toLocaleDateString()}`
    },
    sheets: [
      {
        properties: {
          title: 'Qualified Leads',
          gridProperties: {
            frozenRowCount: 1
          }
        },
        data: [
          {
            startRow: 0,
            startColumn: 0,
            rowData: [
              {
                values: SHEETS_HEADER_ROW.map((header) => ({
                  userEnteredValue: { stringValue: header },
                  userEnteredFormat: {
                    backgroundColor: { red: 0.12, green: 0.16, blue: 0.22 }, // Dark slate
                    textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
                    horizontalAlignment: 'CENTER'
                  }
                }))
              }
            ]
          }
        ]
      }
    ]
  };

  const response = await fetch(createUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Failed to create Google Spreadsheet (Status ${response.status})`);
  }

  const data = await response.json();
  return {
    id: data.spreadsheetId,
    url: data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    title: data.properties?.title || title
  };
}

/**
 * Ensure the target spreadsheet has the required header row if empty
 */
export async function ensureSpreadsheetHeaders(token: string, spreadsheetId: string, sheetName = 'Sheet1'): Promise<void> {
  const getUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A1:Z1`;
  const getRes = await fetch(getUrl, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (getRes.ok) {
    const data = await getRes.json();
    if (!data.values || data.values.length === 0 || !data.values[0] || data.values[0].length === 0) {
      // Set headers
      const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A1?valueInputOption=USER_ENTERED`;
      await fetch(updateUrl, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          range: `${sheetName}!A1`,
          majorDimension: 'ROWS',
          values: [SHEETS_HEADER_ROW]
        })
      });
    }
  }
}

/**
 * Fetch all existing Lead IDs and Emails from the spreadsheet to prevent duplicate rows
 */
export async function getExistingSheetLeadKeys(token: string, spreadsheetId: string, sheetName = 'Sheet1'): Promise<{ idSet: Set<string>; emailSet: Set<string> }> {
  const idSet = new Set<string>();
  const emailSet = new Set<string>();

  try {
    // Read column A (Lead IDs) and column E (Emails)
    const rangeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A2:E`;
    const res = await fetch(rangeUrl, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (res.ok) {
      const data = await res.json();
      const rows: string[][] = data.values || [];
      rows.forEach((row) => {
        const leadId = (row[0] || '').trim();
        const leadEmail = (row[4] || '').trim().toLowerCase();
        if (leadId) idSet.add(leadId);
        if (leadEmail) emailSet.add(leadEmail);
      });
    }
  } catch (err) {
    console.warn('Could not read existing spreadsheet keys for de-duplication:', err);
  }

  return { idSet, emailSet };
}

/**
 * Synchronize leads to a target Google Spreadsheet with duplicate detection
 */
export async function syncLeadsToGoogleSpreadsheet(
  token: string,
  spreadsheetId: string,
  leads: Lead[],
  options?: { sheetName?: string; forceUpdate?: boolean }
): Promise<{ addedCount: number; skippedDuplicateCount: number; totalProcessed: number }> {
  const sheetName = options?.sheetName || 'Qualified Leads';

  // 1. Ensure sheet headers exist
  try {
    await ensureSpreadsheetHeaders(token, spreadsheetId, sheetName);
  } catch {
    // If sheetName doesn't exist, try 'Sheet1'
    try {
      await ensureSpreadsheetHeaders(token, spreadsheetId, 'Sheet1');
    } catch (e) {
      console.warn('Header setup note:', e);
    }
  }

  // 2. Read existing keys to prevent duplicates
  const { idSet, emailSet } = await getExistingSheetLeadKeys(token, spreadsheetId, sheetName).catch(() =>
    getExistingSheetLeadKeys(token, spreadsheetId, 'Sheet1')
  );

  // 3. Filter leads that are not already present in the sheet
  const leadsToAppend: Lead[] = [];
  let skippedDuplicateCount = 0;

  for (const lead of leads) {
    const hasMatchingId = lead.id && idSet.has(lead.id);
    const hasMatchingEmail = lead.email && emailSet.has(lead.email.toLowerCase());

    if (hasMatchingId || hasMatchingEmail) {
      skippedDuplicateCount++;
    } else {
      leadsToAppend.push(lead);
      if (lead.id) idSet.add(lead.id);
      if (lead.email) emailSet.add(lead.email.toLowerCase());
    }
  }

  if (leadsToAppend.length === 0) {
    return {
      addedCount: 0,
      skippedDuplicateCount,
      totalProcessed: leads.length
    };
  }

  // 4. Format rows for Google Sheets API
  const rowData = leadsToAppend.map(formatLeadToSheetRow);

  // 5. Append rows to Spreadsheet
  const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
  
  let appendRes = await fetch(appendUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: `${sheetName}!A1`,
      majorDimension: 'ROWS',
      values: rowData
    })
  });

  // Fallback if sheet tab name differs
  if (!appendRes.ok) {
    const fallbackUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
    appendRes = await fetch(fallbackUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range: 'Sheet1!A1',
        majorDimension: 'ROWS',
        values: rowData
      })
    });
  }

  if (!appendRes.ok) {
    const errorData = await appendRes.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Failed to sync rows to Google Sheet (Status ${appendRes.status})`);
  }

  return {
    addedCount: leadsToAppend.length,
    skippedDuplicateCount,
    totalProcessed: leads.length
  };
}

/**
 * Send an approved follow-up email via Gmail API
 * Base64 URL-safe encodes the standard RFC 2822 email payload
 */
export async function sendEmailViaGmail(
  token: string,
  to: string,
  subject: string,
  body: string,
  options?: { senderName?: string }
): Promise<{ success: boolean; messageId: string; threadId?: string }> {
  // Construct RFC 2822 email message
  const utf8Subject = `=?utf-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`;
  const messageParts = [
    `To: ${to}`,
    `Subject: ${utf8Subject}`,
    'Content-Type: text/plain; charset=utf-8',
    'MIME-Version: 1.0',
    '',
    body
  ];
  const emailContent = messageParts.join('\r\n');

  // Base64url encode the string
  const base64Encoded = btoa(unescape(encodeURIComponent(emailContent)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const sendUrl = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
  const response = await fetch(sendUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw: base64Encoded })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Gmail API send failed (Status ${response.status})`);
  }

  const data = await response.json();
  return {
    success: true,
    messageId: data.id,
    threadId: data.threadId
  };
}
