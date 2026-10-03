export type Role = "expert" | "junior";
export type Status = "Pending" | "Reviewed" | "Refined";
export type Confidence = "Low" | "Moderate" | "High" | null;

export interface FollowUp {
  expected: string;
  conditions: string;
  checkIn: string;
  reported?: string;
  reflection?: string;
  refinedLesson?: string;
}

export interface Experience {
  id: string;
  title: string;
  domain: string;
  author: string;
  createdAt: string;
  situation: string;
  context: string;
  decision: string;
  observed: string[];
  reasoning: string[];
  inferences: string[];
  evidence: string[];
  alternatives: string[];
  constraints: string[];
  uncertainty: string;
  confidence: Confidence;
  outcome: string;
  status: Status;
  concepts: string[];
  related: string[];
  followUp?: FollowUp;
}

export interface Precedent {
  experienceId: string;
  similarities: string[];
  differences: string[];
}

export interface Analysis {
  observations: string;
  evidence: string;
  interpretation: string;
  alternatives: string;
  decision: string;
  uncertainties: string;
}

export interface Task {
  id: string;
  title: string;
  brief: string;
  materials: string[];
  due: string;
  precedents: Precedent[];
  analysis: Analysis;
  savedAt?: string;
  completed?: boolean;
}

export interface Reflection {
  id: string;
  taskId: string;
  createdAt: string;
  original: string;
  precedentIds: string[];
  stance: "Agreed" | "Partly agreed" | "Disagreed";
  agreement: string;
  differences: string;
  learned: string;
  nextTime: string;
}

export interface Question {
  id: string;
  prompt: string;
  observed: string;
  source: string;
  status: "active" | "later" | "dismissed" | "answered";
  answer?: string;
  confidence?: Confidence;
}

export interface PastSession {
  id: string;
  title: string;
  app: string;
  date: string;
  duration: string;
  moments: number;
}

export const PEOPLE = {
  expert: { name: "Maya Chen", initials: "MC", title: "Head of Customer Operations", years: "14 yrs experience" },
  junior: { name: "Arjun Mehta", initials: "AM", title: "Operations Analyst", years: "1 yr experience" },
} as const;

export const SOURCES = [
  { id: "sheet", label: "Q3 Retention Review", app: "Spreadsheet" },
  { id: "deck", label: "Board pack — draft v3", app: "Presentation" },
  { id: "tab", label: "Vendor comparison", app: "Browser tab" },
];

export const QUESTION_BANK: Omit<Question, "id" | "status" | "source">[] = [
  {
    observed: "Sorted the churn table by onboarding channel after scanning the pricing-tier columns.",
    prompt: "What made you investigate onboarding channel instead of the pricing tiers?",
  },
  {
    observed: "Filtered to customers acquired after March.",
    prompt: "What were you expecting to find in the post-March cohort?",
  },
  {
    observed: "Highlighted the partner-referral row (90-day churn 14.2%).",
    prompt: "What evidence would have changed your conclusion here?",
  },
  {
    observed: "Drafted a note: “Hold the price change — fix partner onboarding first.”",
    prompt: "Were there other options you considered?",
  },
  {
    observed: "Added a comment: “Revisit in 6 weeks.”",
    prompt: "Is this something you have validated, or is it still an assumption?",
  },
];

export const SEED_EXPERIENCES: Experience[] = [
  {
    id: "e1",
    title: "Churn spike traced to onboarding channel, not pricing",
    domain: "Retention",
    author: "Maya Chen",
    createdAt: "2026-09-18",
    situation:
      "Quarterly churn rose from 6.1% to 9.4%. Leadership assumed the spring price increase was the cause and asked for a rollback recommendation.",
    context:
      "Price change and a new partner-referral programme launched within three weeks of each other. Data covered two full quarters.",
    decision:
      "Recommended holding the price change and prioritising a fix to partner-referral onboarding.",
    observed: [
      "Churn by pricing tier was roughly flat across tiers (±0.8 pts).",
      "Partner-referral cohort 90-day churn: 14.2% vs. 5.9% for direct sign-ups.",
      "Partner-referral volume tripled after March.",
    ],
    reasoning: [
      "If price were the driver, I'd expect the cheapest tier to react most — it didn't.",
      "The spike lined up with a change in who was arriving, not what they were paying.",
      "Partner-referred customers skipped the guided setup call, which historically predicts retention.",
    ],
    inferences: [
      "Customers referred by partners may have had mismatched expectations about the product scope.",
    ],
    evidence: ["Cohort table by channel", "Setup-call completion rates", "Three support transcripts"],
    alternatives: ["Roll back price for lowest tier only", "Do nothing and wait one more quarter"],
    constraints: [
      "Only two quarters of post-change data.",
      "Price and channel changes overlap, so effects can't be fully separated.",
    ],
    uncertainty:
      "Some price sensitivity may be masked inside the partner cohort. This is a correlation, not a proven cause.",
    confidence: "Moderate",
    outcome: "Awaiting 6-week check-in after onboarding fix.",
    status: "Pending",
    concepts: ["Cohort analysis", "Confounded changes", "Onboarding"],
    related: ["e3", "e4"],
    followUp: {
      expected: "Partner-referral 90-day churn falls below 9% within two cohorts.",
      conditions: "Guided setup call reinstated for partner referrals from Sept 22.",
      checkIn: "2026-11-03",
    },
  },
  {
    id: "e2",
    title: "Delaying a vendor switch despite a 22% cheaper quote",
    domain: "Procurement",
    author: "Maya Chen",
    createdAt: "2026-07-02",
    situation:
      "A new support-tooling vendor quoted 22% less than the incumbent, two months before peak season.",
    context: "The incumbent contract allowed a 90-day extension at the same rate.",
    decision: "Extended the incumbent by 90 days and scheduled a migration pilot after peak.",
    observed: [
      "New vendor's API lacked bulk ticket export.",
      "Peak season historically brings 2.4× ticket volume.",
    ],
    reasoning: [
      "Savings were real but small relative to the cost of a failed migration during peak.",
      "The missing export meant we couldn't roll back cleanly.",
    ],
    inferences: [],
    evidence: ["Vendor feature matrix", "Last two peak-season volume reports"],
    alternatives: ["Switch immediately", "Negotiate incumbent down"],
    constraints: ["Assumes the quote holds after peak."],
    uncertainty: "Vendor said bulk export is on their roadmap; unverified.",
    confidence: "High",
    outcome: "Quote held. Pilot ran in November with no service disruption.",
    status: "Reviewed",
    concepts: ["Timing risk", "Reversibility", "Pilots"],
    related: ["e4"],
    followUp: {
      expected: "Quote remains within 5% after peak.",
      conditions: "Pilot after peak volume subsides.",
      checkIn: "2026-10-01",
      reported: "Quote held at original price. Pilot completed with 40 agents.",
      reflection: "Reversibility mattered more than I initially stated — it was the real deciding factor.",
    },
  },
  {
    id: "e3",
    title: "Flagging a forecast as low-confidence before the board pack",
    domain: "Planning",
    author: "Maya Chen",
    createdAt: "2026-05-14",
    situation:
      "A retention forecast looked unusually optimistic, two days before the board pack deadline.",
    context: "The model had been retrained on data including a one-off enterprise renewal.",
    decision: "Published the forecast with an explicit low-confidence band and a written caveat.",
    observed: ["One renewal accounted for 31% of the quarter's retained revenue."],
    reasoning: [
      "Pulling the forecast would have left the board with nothing; caveating kept it useful.",
      "Naming the single renewal made the uncertainty concrete rather than vague.",
    ],
    inferences: ["The board may weigh caveated forecasts less heavily in decisions."],
    evidence: ["Revenue concentration report", "Model training log"],
    alternatives: ["Delay the forecast", "Exclude the outlier silently"],
    constraints: ["Board audience is non-technical."],
    uncertainty: "Unclear how much the caveat changed the board's discussion.",
    confidence: "Moderate",
    outcome: "Board asked for concentration analysis as a standing item.",
    status: "Refined",
    concepts: ["Communicating uncertainty", "Outliers"],
    related: ["e1"],
    followUp: {
      expected: "Board discussion reflects the caveat.",
      conditions: "Caveat placed on the summary slide.",
      checkIn: "2026-06-20",
      reported: "Board requested concentration analysis every quarter.",
      reflection: "The caveat worked because it was specific. Generic disclaimers get ignored.",
      refinedLesson:
        "When uncertainty comes from a single identifiable source, name it — don't hide it in a range.",
    },
  },
  {
    id: "e4",
    title: "Choosing a regional pilot over a full rollout",
    domain: "Operations",
    author: "Maya Chen",
    createdAt: "2026-03-09",
    situation: "A new escalation process showed promise in one team; leadership wanted it everywhere.",
    context: "Regions differ in staffing levels and ticket mix.",
    decision: "Piloted in two contrasting regions for four weeks before wider rollout.",
    observed: ["Origin team had 30% more senior agents than average."],
    reasoning: [
      "Success in one team might reflect its seniority, not the process.",
      "Choosing contrasting regions would tell us more than choosing similar ones.",
    ],
    inferences: [],
    evidence: ["Staffing mix by region", "Escalation resolution times"],
    alternatives: ["Full rollout", "Single additional team"],
    constraints: ["Four weeks may not capture seasonal variation."],
    uncertainty: "Pilot regions may not represent the smallest teams.",
    confidence: "High",
    outcome: "Worked in one region, needed changes in the other.",
    status: "Reviewed",
    concepts: ["Pilots", "Confounded changes"],
    related: ["e2", "e1"],
  },
];

const emptyAnalysis: Analysis = {
  observations: "",
  evidence: "",
  interpretation: "",
  alternatives: "",
  decision: "",
  uncertainties: "",
};

export const SEED_TASKS: Task[] = [
  {
    id: "t1",
    title: "Retention dip in the Northwind region",
    brief:
      "Northwind's 60-day retention fell from 88% to 81% this quarter. The regional lead believes a recent local price adjustment is responsible and wants a recommendation by Friday.",
    materials: [
      "Northwind cohort export (Jul–Sep)",
      "Regional pricing change memo — Aug 4",
      "Support ticket summary",
      "Note: a new reseller began onboarding customers in July",
    ],
    due: "Fri, Oct 9",
    precedents: [
      {
        experienceId: "e1",
        similarities: [
          "A pricing change is the assumed cause.",
          "A new acquisition channel launched at roughly the same time.",
        ],
        differences: [
          "Northwind's price change was larger (11% vs. 4%) and applied to all tiers.",
          "Only one month of post-change data is available.",
          "The reseller sells to a different customer segment than Maya's partners.",
        ],
      },
      {
        experienceId: "e4",
        similarities: ["Success or failure may reflect team composition."],
        differences: ["This is a diagnosis, not a rollout decision."],
      },
    ],
    analysis: { ...emptyAnalysis },
  },
  {
    id: "t2",
    title: "Renewal recommendation for knowledge-base vendor",
    brief:
      "The knowledge-base vendor's renewal is due in 45 days. A competitor offers 18% savings and a migration service.",
    materials: ["Competitor proposal", "Current contract terms", "Article usage analytics"],
    due: "Wed, Oct 21",
    precedents: [
      {
        experienceId: "e2",
        similarities: ["Cheaper competitor quote close to a deadline."],
        differences: [
          "The competitor offers assisted migration and full export.",
          "No peak season in the next quarter.",
        ],
      },
    ],
    analysis: {
      ...emptyAnalysis,
      observations: "Usage is concentrated in 40 articles. Competitor offers full export.",
    },
  },
  {
    id: "t0",
    title: "Readout of the pricing-page experiment",
    brief: "Interpret a two-week A/B test on the pricing page and recommend next steps.",
    materials: ["Experiment dashboard"],
    due: "Completed Sep 12",
    precedents: [
      {
        experienceId: "e3",
        similarities: ["A result driven by a small number of large accounts."],
        differences: ["Short test window, not a forecast."],
      },
    ],
    analysis: {
      observations: "Variant B lifted conversion 9%, but 3 enterprise sign-ups drove most of it.",
      evidence: "Account-level breakdown.",
      interpretation: "Lift is likely not representative of self-serve users.",
      alternatives: "Ship B; extend test; segment results.",
      decision: "Extend the test two weeks and report self-serve separately.",
      uncertainties: "Whether enterprise visitors behave differently on pricing pages at all.",
    },
    savedAt: "2026-09-10",
    completed: true,
  },
];

export const SEED_REFLECTIONS: Reflection[] = [
  {
    id: "r1",
    taskId: "t0",
    createdAt: "2026-09-12",
    original: "Extend the test and report self-serve separately.",
    precedentIds: ["e3"],
    stance: "Partly agreed",
    agreement:
      "Like Maya, I named the specific accounts driving the result instead of a vague caveat.",
    differences:
      "I chose to extend rather than publish with a caveat — we had time, and her board deadline didn't apply.",
    learned: "Concentration in a few accounts should be checked before any lift is reported.",
    nextTime: "Check account concentration on day one rather than at readout.",
  },
];

export const SEED_QUESTIONS: Question[] = [
  {
    id: "q-old-1",
    prompt: "What would make a regional pilot unsuitable in a different situation?",
    observed: "Selected two contrasting regions in the staffing sheet.",
    source: "Escalation pilot planning",
    status: "later",
  },
  {
    id: "q-old-2",
    prompt: "How confident are you that the vendor's roadmap claim will hold?",
    observed: "Wrote “export on roadmap?” in vendor matrix.",
    source: "Vendor comparison",
    status: "later",
  },
];

export const SEED_SESSIONS: PastSession[] = [
  { id: "s1", title: "Q3 retention investigation", app: "Spreadsheet", date: "Sep 18", duration: "42 min", moments: 5 },
  { id: "s2", title: "Vendor comparison review", app: "Browser tab", date: "Sep 11", duration: "26 min", moments: 3 },
  { id: "s3", title: "Board pack narrative", app: "Presentation", date: "Sep 4", duration: "18 min", moments: 2 },
];
