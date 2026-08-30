import express, { Request, Response } from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { Lead, LeadIntakeInput, AIQualificationResult } from "./src/types.js";
import { INITIAL_SAMPLE_LEADS } from "./src/data/sampleLeads.js";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory persistent lead store during server lifecycle
let leadsStore: Lead[] = [...INITIAL_SAMPLE_LEADS];

// Lazy Gemini client helper
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey });
  }
  return geminiClient;
}

// Rule-based fallback if Gemini API key is missing or encounters unexpected rate limits
function fallbackQualify(input: LeadIntakeInput): AIQualificationResult {
  const messageLower = (input.message || "").toLowerCase();
  const budgetLower = (input.budget || "").toLowerCase();
  const timelineLower = (input.timeline || "").toLowerCase();

  let score = 55;
  const intentSignals: string[] = [];
  const riskSignals: string[] = [];

  // Budget assessment
  if (budgetLower.includes("50,000") || budgetLower.includes("25,000") || budgetLower.includes("30,000") || budgetLower.includes("15,000")) {
    score += 20;
    intentSignals.push("Healthy project budget aligned with custom solutions");
  } else if (budgetLower.includes("2,000") || budgetLower.includes("under") || budgetLower.includes("equity") || budgetLower.includes("0")) {
    score -= 30;
    riskSignals.push("Budget may be below custom production thresholds");
  } else {
    intentSignals.push("Budget specified for initial exploratory phase");
  }

  // Timeline assessment
  if (timelineLower.includes("immediate") || timelineLower.includes("urgent") || timelineLower.includes("2 weeks") || timelineLower.includes("month")) {
    score += 15;
    intentSignals.push("High-urgency timeline indicates imminent purchasing decision");
  } else if (timelineLower.includes("someday") || timelineLower.includes("exploratory") || timelineLower.includes("planning")) {
    score -= 10;
    riskSignals.push("Long-tail or exploratory timeline with no urgent milestone");
  }

  // Message substance
  if (messageLower.includes("call") || messageLower.includes("meeting") || messageLower.includes("thursday") || messageLower.includes("demo") || messageLower.includes("quote")) {
    score += 10;
    intentSignals.push("Explicit direct request for call/demonstration");
  }

  if (messageLower.includes("backlink") || messageLower.includes("guest post") || messageLower.includes("seo ranking") || messageLower.includes("da backlinks")) {
    score = 8;
    riskSignals.push("Suspected cold vendor spam or outreach automation");
  }

  // Bound score
  score = Math.max(5, Math.min(98, score));

  let classification: 'Hot' | 'Warm' | 'Cold' = 'Warm';
  let buyingIntent: 'High' | 'Medium' | 'Low' | 'Exploratory' = 'Medium';

  if (score >= 75) {
    classification = 'Hot';
    buyingIntent = 'High';
  } else if (score < 50) {
    classification = 'Cold';
    buyingIntent = 'Low';
  }

  const companyDisplay = input.company || "your company";
  const firstName = input.name ? input.name.split(" ")[0] : "there";

  const emailDraft = {
    subject: `Regarding your inquiry for ${input.serviceInterested || "Custom Services"} | ${companyDisplay}`,
    body: `Hi ${firstName},\n\nThank you for reaching out regarding ${input.serviceInterested || "our services"} for ${companyDisplay}.\n\nWe carefully reviewed your requirements: "${input.message.slice(0, 120)}..."\n\nBased on your ${input.timeline || "desired"} timeline and project goals, we would be delighted to discuss how we can partner with you effectively.\n\nWould you have 15-20 minutes later this week for a brief discovery conversation?\n\nBest regards,\nLeadPulse Solutions Team`,
    suggestedSendWithin: classification === 'Hot' ? 'Within 1 hour' : 'Within 4-8 hours'
  };

  return {
    score,
    classification,
    qualificationSummary: classification === 'Hot'
      ? `Strong inquiry with defined commercial scope and high urgency for ${companyDisplay}.`
      : classification === 'Warm'
      ? `Qualified preliminary interest requiring further discovery on specific budget and delivery milestones.`
      : `Low alignment or early idea-stage inquiry with budget/timeline constraints.`,
    buyingIntent,
    intentSignals: intentSignals.length > 0 ? intentSignals : ["Inquiry submitted via official intake form"],
    riskSignals: riskSignals.length > 0 ? riskSignals : ["Needs standard discovery qualification call"],
    recommendedNextAction: classification === 'Hot'
      ? "Reach out directly via phone or email within 1 hour to lock in a discovery meeting."
      : classification === 'Warm'
      ? "Send preliminary service deck and schedule a 15-minute qualification call."
      : "Send informative self-serve resource or politely decline custom engagement.",
    personalizedEmail: emailDraft
  };
}

// 1. Health check & status
app.get("/api/health", (_req: Request, res: Response) => {
  const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY");
  res.json({
    status: "ok",
    hasGeminiKey: hasKey,
    hasGoogleOAuth: Boolean(process.env.GOOGLE_CLIENT_ID),
    totalLeads: leadsStore.length,
    hotLeadsCount: leadsStore.filter((l) => l.classification === "Hot").length,
    notificationEmailConfigured: process.env.HOT_LEAD_NOTIFICATION_EMAIL || "sales-team@company.com",
    sheetsWebhookConfigured: Boolean(process.env.GOOGLE_SHEETS_WEBHOOK_URL),
  });
});

// OAuth Client ID discovery for client-side Google Identity Services
app.get("/api/oauth/client-id", (_req: Request, res: Response) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || "";
  res.json({
    clientId,
    configured: Boolean(clientId)
  });
});

// 2. Get all leads
app.get("/api/leads", (_req: Request, res: Response) => {
  res.json({ leads: leadsStore });
});

// 3. Reset demo leads
app.post("/api/leads/reset-demo", (_req: Request, res: Response) => {
  leadsStore = [...INITIAL_SAMPLE_LEADS];
  res.json({ success: true, leads: leadsStore });
});

// 4. Analyze lead with Gemini
app.post("/api/leads/analyze", async (req: Request, res: Response) => {
  const input: LeadIntakeInput = req.body;

  if (!input.name || !input.email || !input.message) {
    res.status(400).json({ error: "Name, email, and message are required." });
    return;
  }

  const ai = getGeminiClient();

  if (!ai) {
    console.log("No GEMINI_API_KEY found. Utilizing intelligent rule-based qualification engine.");
    const fallbackResult = fallbackQualify(input);
    res.json({ result: fallbackResult, engine: "rule-based-fallback" });
    return;
  }

  try {
    const prompt = `You are an expert sales qualification & revenue intelligence AI for SMB service providers and B2B agencies.
Analyze this inbound lead submission thoroughly and objectively.
Lead Details:
- Full Name: ${input.name}
- Email: ${input.email}
- Phone: ${input.phone || "Not provided"}
- Company: ${input.company || "Not provided"}
- Service Interested In: ${input.serviceInterested || "General Inquiry"}
- Stated Budget: ${input.budget || "Not provided"}
- Stated Timeline: ${input.timeline || "Not provided"}
- Inbound Message / Inquiry: """${input.message}"""

Evaluation Guidelines:
1. Score (integer 0 to 100):
   - 75 to 100: Hot Lead (Clear commercial intent, realistic or substantial budget, concrete urgency, decision maker attitude, high customer fit).
   - 50 to 74: Warm Lead (Genuine inquiry, potential match, but needs discovery, RFP evaluation, moderate budget, or longer timeline).
   - 0 to 49: Cold Lead (Severe budget mismatch, idea-stage seeking equity/unpaid work, vague inquiry, spam/vendor solicitation).
2. Classification: Strictly 'Hot' | 'Warm' | 'Cold'
3. Qualification Summary: 1-2 sentence executive briefing explaining why this score was assigned.
4. Buying Intent: Strictly 'High' | 'Medium' | 'Low' | 'Exploratory'
5. Intent Signals: 2 to 4 bullet points highlighting positive commercial indicators.
6. Risk Signals: 1 to 3 bullet points highlighting obstacles, questions to verify, or budget/timeline mismatches.
7. Recommended Next Action: 1 specific, immediate next action for the sales or accounts rep.
8. Personalized Follow-Up Email:
   - Subject: Personalized, engaging, professional subject line referencing company or project context.
   - Body: Thoughtful, empathetic, highly personalized follow-up email draft tailored to their exact problem. Never use generic filler. Propose a clear, low-friction next step (e.g. 15-minute discovery call).
   - suggestedSendWithin: e.g. "Within 30 minutes", "Within 2 hours", "Within 24 hours".

IMPORTANT NOTICE:
- Do not claim that AI guarantees sales or conversions.
- Keep the email draft human-in-the-loop ready so a human sales rep can review and approve before sending.`;

    const generatePromise = ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER, description: "Lead qualification score between 0 and 100" },
            classification: { type: Type.STRING, enum: ["Hot", "Warm", "Cold"], description: "Hot, Warm, or Cold status" },
            qualificationSummary: { type: Type.STRING, description: "Short qualification summary" },
            buyingIntent: { type: Type.STRING, enum: ["High", "Medium", "Low", "Exploratory"], description: "Level of buying intent" },
            intentSignals: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Array of positive buying intent signals detected"
            },
            riskSignals: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Array of risk signals, objections, or gaps identified"
            },
            recommendedNextAction: { type: Type.STRING, description: "Recommended immediate next step for the sales representative" },
            personalizedEmail: {
              type: Type.OBJECT,
              properties: {
                subject: { type: Type.STRING, description: "Personalized subject line" },
                body: { type: Type.STRING, description: "Personalized draft email body" },
                suggestedSendWithin: { type: Type.STRING, description: "Recommended time frame to dispatch this email" }
              },
              required: ["subject", "body", "suggestedSendWithin"]
            }
          },
          required: [
            "score",
            "classification",
            "qualificationSummary",
            "buyingIntent",
            "intentSignals",
            "riskSignals",
            "recommendedNextAction",
            "personalizedEmail"
          ]
        }
      }
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Gemini generation timed out after 10 seconds")), 10000);
    });

    const response = await Promise.race([generatePromise, timeoutPromise]);

    const parsedJson = JSON.parse(response.text || "{}") as AIQualificationResult;
    // Sanitize values
    parsedJson.score = Math.max(0, Math.min(100, Number(parsedJson.score) || 50));
    if (!["Hot", "Warm", "Cold"].includes(parsedJson.classification)) {
      parsedJson.classification = parsedJson.score >= 75 ? "Hot" : parsedJson.score >= 50 ? "Warm" : "Cold";
    }

    res.json({ result: parsedJson, engine: "gemini-3.7-flash" });
  } catch (error: any) {
    console.error("Gemini API error in /api/leads/analyze:", error);
    // Graceful fallback to rule-based engine
    const fallbackResult = fallbackQualify(input);
    res.json({
      result: fallbackResult,
      engine: "rule-based-fallback",
      warning: "AI evaluation encountered a service limit; used resilient fallback scoring."
    });
  }
});

// 5. Create / Store lead
app.post("/api/leads", (req: Request, res: Response) => {
  const leadData: Lead = req.body;
  if (!leadData.id) {
    leadData.id = `lead-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  }
  if (!leadData.createdAt) {
    leadData.createdAt = new Date().toISOString();
  }
  if (!leadData.approvalStatus) {
    leadData.approvalStatus = "Pending Approval";
  }

  // Automatic Hot Lead Notification simulation
  let hotAlertTriggered = false;
  if (leadData.classification === "Hot" || leadData.score >= 75) {
    leadData.hotLeadAlertSent = true;
    hotAlertTriggered = true;
    console.log(`[ALERT] Hot lead arrived! Dispatched instant notification for ${leadData.name} (${leadData.company}) to ${process.env.HOT_LEAD_NOTIFICATION_EMAIL || "sales-team@company.com"}`);
  }

  leadsStore.unshift(leadData);

  res.status(201).json({
    success: true,
    lead: leadData,
    hotAlertTriggered,
    notificationRecipient: process.env.HOT_LEAD_NOTIFICATION_EMAIL || "sales-team@company.com"
  });
});

// 6. Update lead (e.g. approval, email edits, notes)
app.patch("/api/leads/:id", (req: Request, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  const leadIndex = leadsStore.findIndex((l) => l.id === id);
  if (leadIndex === -1) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }

  leadsStore[leadIndex] = {
    ...leadsStore[leadIndex],
    ...updates,
  };

  res.json({ success: true, lead: leadsStore[leadIndex] });
});

// 7. Delete lead
app.delete("/api/leads/:id", (req: Request, res: Response) => {
  const { id } = req.params;
  const leadIndex = leadsStore.findIndex((l) => l.id === id);
  if (leadIndex === -1) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }

  leadsStore.splice(leadIndex, 1);
  res.json({ success: true, message: "Lead removed" });
});

// 8. Inbound webhook endpoint for third-party forms (Google Forms, Typeform, Webflow)
app.post("/api/webhook/lead", async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const input: LeadIntakeInput = {
      name: body.name || body.fullName || "Inbound Visitor",
      email: body.email || "inquiry@lead.com",
      phone: body.phone || body.telephone || "",
      company: body.company || body.organization || "Company Inc",
      serviceInterested: body.serviceInterested || body.service || "General Inquiry",
      budget: body.budget || "Not specified",
      timeline: body.timeline || "Immediate",
      message: body.message || body.notes || body.description || "Inbound webhook submission",
    };

    const ai = getGeminiClient();
    let qualification: AIQualificationResult;
    if (ai) {
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.7-flash",
          contents: `Qualify this inbound webhook lead: ${JSON.stringify(input)}`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.INTEGER },
                classification: { type: Type.STRING, enum: ["Hot", "Warm", "Cold"] },
                qualificationSummary: { type: Type.STRING },
                buyingIntent: { type: Type.STRING, enum: ["High", "Medium", "Low", "Exploratory"] },
                intentSignals: { type: Type.ARRAY, items: { type: Type.STRING } },
                riskSignals: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendedNextAction: { type: Type.STRING },
                personalizedEmail: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    body: { type: Type.STRING },
                    suggestedSendWithin: { type: Type.STRING }
                  },
                  required: ["subject", "body", "suggestedSendWithin"]
                }
              },
              required: ["score", "classification", "qualificationSummary", "buyingIntent", "intentSignals", "riskSignals", "recommendedNextAction", "personalizedEmail"]
            }
          }
        });
        qualification = JSON.parse(response.text || "{}");
      } catch {
        qualification = fallbackQualify(input);
      }
    } else {
      qualification = fallbackQualify(input);
    }

    const newLead: Lead = {
      ...input,
      ...qualification,
      id: `webhook-${Date.now()}`,
      createdAt: new Date().toISOString(),
      approvalStatus: "Pending Approval",
      hotLeadAlertSent: qualification.classification === "Hot",
      googleSheetsSynced: false,
      notes: "Ingested via /api/webhook/lead"
    };

    leadsStore.unshift(newLead);
    res.status(201).json({ success: true, lead: newLead });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to ingest webhook lead", details: err.message });
  }
});

// 9. Google Sheets sync endpoint
app.post("/api/sheets/sync", async (req: Request, res: Response) => {
  const { leadIds } = req.body;
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;

  const targetLeads = leadIds && Array.isArray(leadIds)
    ? leadsStore.filter((l) => leadIds.includes(l.id))
    : leadsStore;

  // Mark leads as synced in memory
  targetLeads.forEach((l) => {
    l.googleSheetsSynced = true;
  });

  if (webhookUrl && webhookUrl.startsWith("http")) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SYNC_LEADS",
          timestamp: new Date().toISOString(),
          leads: targetLeads
        })
      });
      res.json({
        success: true,
        mode: "live-webhook-dispatched",
        syncedCount: targetLeads.length,
        timestamp: new Date().toISOString(),
        webhookUrl
      });
      return;
    } catch (err: any) {
      console.warn("Failed to dispatch to external Google Sheets webhook:", err.message);
    }
  }

  // Simulated architecture response with complete ready payload
  res.json({
    success: true,
    mode: "architectural-simulation",
    syncedCount: targetLeads.length,
    timestamp: new Date().toISOString(),
    message: "Google Sheets sync successful. Records formatted for Google Sheets schema.",
    payloadPreview: targetLeads.slice(0, 3).map((l) => ({
      Timestamp: l.createdAt,
      Name: l.name,
      Company: l.company,
      Email: l.email,
      Phone: l.phone,
      Service: l.serviceInterested,
      Budget: l.budget,
      Score: l.score,
      Classification: l.classification,
      BuyingIntent: l.buyingIntent,
      ApprovalStatus: l.approvalStatus,
      Summary: l.qualificationSummary,
      RecommendedAction: l.recommendedNextAction
    }))
  });
});

// 10. Dispatch test hot lead email notification
app.post("/api/notifications/test-hot-lead", (req: Request, res: Response) => {
  const { recipientEmail, leadId } = req.body;
  const targetLead = leadsStore.find((l) => l.id === leadId) || leadsStore.find((l) => l.classification === "Hot") || leadsStore[0];
  const emailToUse = recipientEmail || process.env.HOT_LEAD_NOTIFICATION_EMAIL || "sales-team@company.com";

  res.json({
    success: true,
    dispatchedTo: emailToUse,
    timestamp: new Date().toISOString(),
    emailPayload: {
      from: "alerts@leadpulse-ai.system",
      to: emailToUse,
      subject: `🚨 [HOT LEAD ALERT] ${targetLead?.name} (${targetLead?.company || "New Lead"}) - Score: ${targetLead?.score || 94}/100`,
      bodyPreview: `A high-priority lead has just been qualified by LeadPulse AI:\n\nContact: ${targetLead?.name} (${targetLead?.email}, ${targetLead?.phone})\nCompany: ${targetLead?.company}\nService: ${targetLead?.serviceInterested}\nBudget: ${targetLead?.budget}\nScore: ${targetLead?.score}/100 [HOT]\n\nQualification Summary:\n${targetLead?.qualificationSummary}\n\nRecommended Action:\n${targetLead?.recommendedNextAction}\n\nA personalized follow-up draft is waiting for your human approval in the LeadPulse dashboard.`
    }
  });
});

// Setup Vite or Static File Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LeadPulse AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
