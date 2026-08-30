import { Lead } from '../types';

export function exportLeadsToCsv(leads: Lead[], filename = `leadpulse_leads_${new Date().toISOString().slice(0, 10)}.csv`) {
  if (!leads || leads.length === 0) {
    alert("No leads available to export.");
    return;
  }

  const headers = [
    "Lead ID",
    "Date Created",
    "Name",
    "Company",
    "Email",
    "Phone",
    "Service Interested In",
    "Budget",
    "Timeline",
    "Score",
    "Classification",
    "Buying Intent",
    "Qualification Summary",
    "Recommended Next Action",
    "Intent Signals",
    "Risk Signals",
    "Approval Status",
    "Email Subject Draft",
    "Email Body Draft",
    "Customer Message"
  ];

  const escapeCsvCell = (val: any) => {
    if (val === undefined || val === null) return '""';
    const str = Array.isArray(val) ? val.join(" | ") : String(val);
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const rows = leads.map(lead => [
    escapeCsvCell(lead.id),
    escapeCsvCell(lead.createdAt),
    escapeCsvCell(lead.name),
    escapeCsvCell(lead.company),
    escapeCsvCell(lead.email),
    escapeCsvCell(lead.phone),
    escapeCsvCell(lead.serviceInterested),
    escapeCsvCell(lead.budget),
    escapeCsvCell(lead.timeline),
    escapeCsvCell(lead.score),
    escapeCsvCell(lead.classification),
    escapeCsvCell(lead.buyingIntent),
    escapeCsvCell(lead.qualificationSummary),
    escapeCsvCell(lead.recommendedNextAction),
    escapeCsvCell(lead.intentSignals),
    escapeCsvCell(lead.riskSignals),
    escapeCsvCell(lead.approvalStatus),
    escapeCsvCell(lead.approvedEmailContent?.subject || lead.personalizedEmail?.subject || ""),
    escapeCsvCell(lead.approvedEmailContent?.body || lead.personalizedEmail?.body || ""),
    escapeCsvCell(lead.message)
  ]);

  const csvContent = [
    headers.map(h => `"${h}"`).join(","),
    ...rows.map(r => r.join(","))
  ].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
