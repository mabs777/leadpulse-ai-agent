import { Lead } from '../types';

export const INITIAL_SAMPLE_LEADS: Lead[] = [
  {
    id: 'lead-101',
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(), // 18 mins ago
    name: 'Marcus Vance',
    email: 'm.vance@apexlogistics.io',
    phone: '+1 (555) 382-9014',
    company: 'Apex Logistics Solutions',
    serviceInterested: 'Custom Enterprise Portal & API Integrations',
    budget: '$25,000 - $50,000',
    timeline: 'Immediate (Within 2 weeks)',
    message: 'Our dispatch and driver portal is currently losing us 4+ hours per route due to legacy software lag. We have executive sign-off and allocated Q3 budget. Looking for an experienced team that can handle custom API integrations with Samsara telematics. Can we get on a 20-minute discovery call this Thursday at 2:00 PM EST?',
    score: 94,
    classification: 'Hot',
    qualificationSummary: 'High-urgency enterprise operational need with pre-allocated budget, executive authorization, and concrete discovery call request.',
    buyingIntent: 'High',
    intentSignals: [
      'Pre-allocated Q3 budget approved by leadership',
      'Quantified acute pain point: 4+ hours lost daily per route',
      'Immediate delivery timeline (< 2 weeks start)',
      'Direct scheduling request with exact date & time provided'
    ],
    riskSignals: [
      'Requires verified technical experience with Samsara telematics API'
    ],
    recommendedNextAction: 'Confirm Thursday 2:00 PM EST discovery call immediately; send Samsara/logistics architecture case study.',
    personalizedEmail: {
      subject: 'Confirming our call this Thursday at 2 PM EST | Apex Logistics API & Portal',
      body: `Hi Marcus,

Thank you for reaching out to us. 

Losing 4+ hours per route to dispatcher and portal latency is an acute operational drain, especially when managing high-density fleets. We have deep experience architecting scalable internal portals and integrating directly with Samsara telematics and real-time fleet APIs.

Thursday at 2:00 PM EST works seamlessly on our end for a 20-minute discovery session. I'll send over a calendar invite shortly along with a brief case study on how we reduced workflow dispatch lag for a regional freight partner.

Looking forward to speaking with you then.

Best regards,
LeadPulse Solutions Team`,
      suggestedSendWithin: 'Within 30 minutes'
    },
    approvalStatus: 'Pending Approval',
    hotLeadAlertSent: true,
    googleSheetsSynced: true,
    notes: 'High priority lead. Forwarded alert to senior solutions engineer.'
  },
  {
    id: 'lead-102',
    createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(), // ~2.3 hours ago
    name: 'Elena Rostova',
    email: 'elena@bionutralabs.com',
    phone: '+1 (555) 719-4420',
    company: 'BioNutra Labs',
    serviceInterested: 'E-Commerce Re-architecture & Growth Funnels',
    budget: '$15,000 - $30,000',
    timeline: 'Within 30 days',
    message: 'We are expanding our nutraceutical brand into recurring subscription boxes and wholesale B2B portals. Our current store drops over 55% of customers at the checkout funnel. We need a headless Shopify build with custom subscription billing logic before our national marketing campaign kicks off next month.',
    score: 87,
    classification: 'Hot',
    qualificationSummary: 'Strong commercial alignment with verified marketing campaign deadline, high checkout bounce pain point, and solid budget.',
    buyingIntent: 'High',
    intentSignals: [
      'Firm impending deadline tied to national PR/marketing campaign',
      'Clear revenue upside: fixing a 55% checkout abandonment rate',
      'Defined scope: headless Shopify + subscription billing logic'
    ],
    riskSignals: [
      'Aggressive 30-day turnaround requires rapid milestone scoping'
    ],
    recommendedNextAction: 'Review checkout audit metrics and propose an initial technical scoping workshop this week.',
    personalizedEmail: {
      subject: 'Eliminating the 55% checkout drop-off before your national launch | BioNutra Labs',
      body: `Hi Elena,

Congratulations on the upcoming national launch for BioNutra Labs!

A 55% drop-off at checkout is a huge opportunity—recapturing even a fraction of those lost subscriptions directly transforms your campaign ROI. Our team specializes in high-velocity headless Shopify builds and seamless subscription logic engineered specifically for speed and frictionless checkout.

Given your 30-day runway, we should move quickly. Would you have 15 minutes tomorrow or Wednesday morning to review your current checkout bottleneck and map out an expedited delivery schedule?

Warm regards,
LeadPulse Solutions Team`,
      suggestedSendWithin: 'Within 1 hour'
    },
    approvalStatus: 'Approved',
    approvedEmailContent: {
      subject: 'Eliminating the 55% checkout drop-off before your national launch | BioNutra Labs',
      body: `Hi Elena,\n\nCongratulations on the upcoming national launch for BioNutra Labs!\n\nA 55% drop-off at checkout is a huge opportunity—recapturing even a fraction of those lost subscriptions directly transforms your campaign ROI. Our team specializes in high-velocity headless Shopify builds and seamless subscription logic engineered specifically for speed and frictionless checkout.\n\nGiven your 30-day runway, we should move quickly. Would you have 15 minutes tomorrow or Wednesday morning to review your current checkout bottleneck and map out an expedited delivery schedule?\n\nWarm regards,\nLeadPulse Solutions Team`,
      approvedAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
      sentAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
      approvedBy: 'Sales Director'
    },
    hotLeadAlertSent: true,
    googleSheetsSynced: true,
    notes: 'Approved and sent by sales director. Follow-up meeting scheduled.'
  },
  {
    id: 'lead-103',
    createdAt: new Date(Date.now() - 1000 * 60 * 360).toISOString(), // 6 hours ago
    name: 'David Chen',
    email: 'dchen@cascadehealthgroup.org',
    phone: '+1 (555) 843-1102',
    company: 'Cascade Healthcare Group',
    serviceInterested: 'Workflow Automation & Patient Intake System',
    budget: '$10,000 - $20,000',
    timeline: '1-3 Months',
    message: 'We are currently evaluating solutions to replace our manual clipboard patient onboarding process across 4 outpatient clinics. We have a committee meeting next month to review formal vendor proposals and security compliance (HIPAA). Looking for technical capabilities and preliminary pricing ranges.',
    score: 68,
    classification: 'Warm',
    qualificationSummary: 'Legitimate multi-clinic initiative with realistic timeframe, but currently in exploratory RFP committee stage with multiple vendors.',
    buyingIntent: 'Medium',
    intentSignals: [
      'Multi-location footprint (4 clinics) indicates good lifetime value',
      'Structured evaluation committee with planned decision milestone',
      'Realistic budget baseline for intake automation'
    ],
    riskSignals: [
      'Competitive RFP bake-off with multiple undisclosed vendors',
      'Strict HIPAA compliance and committee sign-offs required',
      'Decision process stretches across 1-3 months'
    ],
    recommendedNextAction: 'Send HIPAA compliance certification sheet, security overview, and preliminary pricing tiers for committee review.',
    personalizedEmail: {
      subject: 'HIPAA-compliant patient intake workflows for Cascade Healthcare Group',
      body: `Hi David,

Thank you for reaching out regarding Cascade Healthcare Group's digital intake initiative.

Modernizing onboarding across 4 outpatient clinics eliminates duplicate data entry and elevates patient satisfaction from day one. Because security is paramount in healthcare workflows, our intake automations are built from the ground up with end-to-end encryption, strict access controls, and full HIPAA compliance.

I'd be glad to share our healthcare security overview and a high-level pricing matrix tailored for your committee's review next month. Are you available for a brief 15-minute introductory call this week so we can tailor the proposal accurately to your clinical EHR requirements?

Best regards,
LeadPulse Solutions Team`,
      suggestedSendWithin: 'Within 4 hours'
    },
    approvalStatus: 'Pending Approval',
    hotLeadAlertSent: false,
    googleSheetsSynced: true
  },
  {
    id: 'lead-104',
    createdAt: new Date(Date.now() - 1000 * 60 * 950).toISOString(), // ~16 hours ago
    name: 'Sarah Jenkins',
    email: 'sjenkins@summitpeakrealty.com',
    phone: '+1 (555) 902-3371',
    company: 'Summit Peak Realty',
    serviceInterested: 'Local SEO & Lead Generation Campaign',
    budget: '$5,000 - $10,000',
    timeline: '1-3 Months',
    message: 'We want to boost inbound homeowner listings for our regional real estate branch. We had a poor experience with a previous agency that promised instant rankings. We want to know your exact deliverables, reporting cadence, and whether you offer performance milestones before signing.',
    score: 61,
    classification: 'Warm',
    qualificationSummary: 'Genuine local commercial intent with cautious buyer mindset due to prior agency disappointment; needs transparent milestone proof.',
    buyingIntent: 'Medium',
    intentSignals: [
      'Identified commercial goal: inbound homeowner listings',
      'Adequate monthly retainer budget ($5k - $10k)',
      'Clear understanding of reporting and deliverable expectations'
    ],
    riskSignals: [
      'Burnt by previous agency; heightened skepticism regarding guarantees',
      'Requires delicate consultation to set realistic performance expectations'
    ],
    recommendedNextAction: 'Share transparent SEO case studies with verified local ranking milestones and offer an audit breakdown call.',
    personalizedEmail: {
      subject: 'Transparent listing generation & search strategy for Summit Peak Realty',
      body: `Hi Sarah,

I completely understand your frustration with past agency experiences. The digital marketing space is unfortunately filled with unrealistic "instant ranking" promises that fail to deliver genuine local business value.

Our approach is built entirely on full deliverable transparency, verified local search citations, and weekly performance dashboards tracking actual inbound inquiries—not vanity metrics. We do not make generic guarantees; instead, we map out clear 30/60/90 day sprint milestones.

I'd welcome the chance to walk you through a brief local market audit for your branch and share how we structure our reporting. Would Thursday morning work for a no-pressure discussion?

Best regards,
LeadPulse Solutions Team`,
      suggestedSendWithin: 'Within 4 hours'
    },
    approvalStatus: 'Pending Approval',
    hotLeadAlertSent: false,
    googleSheetsSynced: false
  },
  {
    id: 'lead-105',
    createdAt: new Date(Date.now() - 1000 * 60 * 1600).toISOString(), // ~26 hours ago
    name: 'Arthur Pendelton',
    email: 'arthur.p.freelance@gmail.com',
    phone: '+1 (555) 201-9988',
    company: 'Independent Project / Stealth',
    serviceInterested: 'Custom Mobile App Development',
    budget: 'Under $2,000',
    timeline: 'Exploratory / Planning',
    message: 'I have a revolutionary concept for a social marketplace app like Uber for dog grooming. I currently don\'t have upfront funding or a tech co-founder, but I am looking for a development shop that can build an MVP on equity or deferred payment once we launch on Kickstarter.',
    score: 22,
    classification: 'Cold',
    qualificationSummary: 'Severe budget and timing mismatch. Unfunded idea-stage request seeking speculative equity or deferred compensation.',
    buyingIntent: 'Low',
    intentSignals: [
      'Passionate founder with defined consumer concept'
    ],
    riskSignals: [
      'Sub-$2,000 budget is far below custom production mobile app thresholds',
      'No funding, revenue, or validated customer traction',
      'Proposing deferred payment / equity instead of commercial contract'
    ],
    recommendedNextAction: 'Politely decline custom bespoke agency development; provide link to no-code MVP builder resources and bootstrapping guide.',
    personalizedEmail: {
      subject: 'Your mobile app concept & early-stage resources | LeadPulse',
      body: `Hi Arthur,

Thank you for sharing your concept with us! The pet care on-demand sector continues to see exciting activity.

Because our studio focuses on production-grade custom engineering for established businesses, our commercial minimums are generally outside your current budget range, and we are unable to take on equity or deferred compensation projects.

For early-stage validation, we highly recommend exploring no-code platforms such as FlutterFlow or Bubble, which allow founders to build and test initial MVPs with early users before seeking seed capital.

We wish you tremendous success with your launch and Kickstarter campaign!

Best regards,
LeadPulse Solutions Team`,
      suggestedSendWithin: 'Standard 24-48 hours'
    },
    approvalStatus: 'Draft',
    hotLeadAlertSent: false,
    googleSheetsSynced: false,
    notes: 'Low fit for commercial custom development.'
  },
  {
    id: 'lead-106',
    createdAt: new Date(Date.now() - 1000 * 60 * 2500).toISOString(), // ~41 hours ago
    name: 'SEO Backlink Outreach',
    email: 'outreach@quickrankblast.xyz',
    phone: '+44 7700 900123',
    company: 'FastRank Web Media',
    serviceInterested: 'Other',
    budget: 'Under $2,000',
    timeline: 'Exploratory / Planning',
    message: 'Dear webmaster, we noticed your website lacks high DA backlinks. We can provide 1000 PBN guest post links for $99. Reply back if interested.',
    score: 6,
    classification: 'Cold',
    qualificationSummary: 'Automated spam/promotional solicitation with zero genuine service intent.',
    buyingIntent: 'Low',
    intentSignals: [],
    riskSignals: [
      'Cold link-vendor solicitation',
      'Automated scraper email'
    ],
    recommendedNextAction: 'Archive or decline lead; no follow-up required.',
    personalizedEmail: {
      subject: 'Inquiry received',
      body: 'Thank you for reaching out. We do not purchase third-party backlink packages. Please remove this address from your mailing list.',
      suggestedSendWithin: 'N/A'
    },
    approvalStatus: 'Declined',
    hotLeadAlertSent: false,
    googleSheetsSynced: false,
    notes: 'Marked as spam / solicitation.'
  }
];
