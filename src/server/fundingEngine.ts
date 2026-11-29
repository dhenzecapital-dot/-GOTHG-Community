import { GoogleGenAI } from '@google/genai';
import { ORG_INFO, PROGRAM_DIVISIONS } from '../shared/constants.ts';
import { GRANT_DOCUMENT_TYPES, SDG_GOALS } from '../shared/sdgCatalog.ts';
import { getAIProviderStatus } from './aiOrchestrator.ts';
import { logAuditEvent } from './audit.ts';
import type { AuthenticatedUser } from './auth.ts';
import { db, toPlain, toPlainList } from './db.ts';

export type EligibilityStatus =
  | 'Potential match'
  | 'Eligibility not yet confirmed'
  | 'Eligible based on available criteria'
  | 'Ineligible'
  | 'Requires further verification';

export interface MatchBreakdown {
  sdgPoints: number;
  divisionPoints: number;
  budgetPoints: number;
  geoPoints: number;
  entityPoints: number;
  readinessPoints: number;
}

export interface FundingMatchResult {
  programId: number;
  programCode: string;
  programTitle: string;
  programStatus: string;
  primarySdg: number;
  divisionId: number;
  opportunityId: number;
  opportunityTitle: string;
  funderName: string;
  fundingCategory: string;
  potentialAmountPhp: number;
  score: number;
  eligibilityStatus: EligibilityStatus;
  breakdown: MatchBreakdown;
  pros: string[];
  gaps: string[];
  disclaimer: string;
}

function safeJsonArray<T>(raw: unknown, fallback: T[] = []): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function computeSingleMatch(program: any, opp: any): FundingMatchResult {
  const progSdgs = new Set<number>([
    Number(program.primary_sdg || 1),
    ...safeJsonArray<number>(program.sdg_numbers_json, []),
  ]);
  const oppSdgs = safeJsonArray<number>(opp.sdg_numbers_json, []);
  const sharedSdgs = oppSdgs.filter((s) => progSdgs.has(Number(s)));

  // 1. SDG alignment (0-35)
  let sdgPoints = 0;
  if (oppSdgs.length > 0 && sharedSdgs.length > 0) {
    const primaryHit = oppSdgs.includes(Number(program.primary_sdg)) ? 18 : 10;
    const ratio = Math.min(1, sharedSdgs.length / Math.max(1, Math.min(oppSdgs.length, 3)));
    sdgPoints = Math.min(35, Math.round(primaryHit + ratio * 17));
  } else if (oppSdgs.length === 0) {
    sdgPoints = 12;
  }

  // 2. Division / thematic alignment (0-15)
  const secondaryDivs = safeJsonArray<number>(program.secondary_divisions_json, []);
  let divisionPoints = 4;
  if (Number(opp.division_id) === Number(program.division_id)) {
    divisionPoints = 15;
  } else if (opp.division_id && secondaryDivs.includes(Number(opp.division_id))) {
    divisionPoints = 10;
  }

  // 3. Budget fit (0-15)
  const progBudget = Number(program.estimated_budget_php || program.budget_php || 0);
  const oppCeiling = Number(opp.potential_amount_php || 0);
  let budgetPoints = 8;
  if (oppCeiling > 0 && progBudget > 0) {
    if (progBudget <= oppCeiling) {
      budgetPoints = progBudget >= oppCeiling * 0.1 ? 15 : 11;
    } else if (progBudget <= oppCeiling * 1.5) {
      budgetPoints = 9;
    } else {
      budgetPoints = 4;
    }
  }

  // 4. Geographic eligibility (0-15)
  const oppGeo = String(opp.geographic_eligibility || '').toLowerCase();
  const progGeo = String(program.geographic_coverage || '').toLowerCase();
  let geoPoints = 8;
  if (oppGeo.includes('philippines') || oppGeo.includes('global') || oppGeo.includes('asia')) {
    geoPoints = 15;
  } else if (progGeo && oppGeo && progGeo.includes(oppGeo)) {
    geoPoints = 13;
  }

  // 5. Legal entity & applicant type match (0-10)
  const applicantTypes = String(opp.eligible_applicant_types || '').toLowerCase();
  let entityPoints = 5;
  let explicitIneligible = false;
  if (
    applicantTypes.includes('non-profit') ||
    applicantTypes.includes('nonprofit') ||
    applicantTypes.includes('ngo') ||
    applicantTypes.includes('fbo') ||
    applicantTypes.includes('faith') ||
    applicantTypes.includes('cso')
  ) {
    entityPoints = 10;
  } else if (applicantTypes.includes('lgu') || applicantTypes.includes('academic') || applicantTypes.includes('consortium')) {
    entityPoints = 6;
  } else if (applicantTypes.includes('for-profit only') || applicantTypes.includes('government agency only')) {
    entityPoints = 0;
    explicitIneligible = true;
  }

  // 6. Program governance readiness (0-10)
  const status = String(program.status || 'Draft');
  let readinessPoints = 4;
  if (['Approved', 'Active'].includes(status)) readinessPoints = 10;
  else if (status === 'Pending Approval') readinessPoints = 7;
  else if (status === 'Template (Pending Review)') readinessPoints = 5;

  const score = Math.max(0, Math.min(100, sdgPoints + divisionPoints + budgetPoints + geoPoints + entityPoints + readinessPoints));

  const pros: string[] = [];
  const gaps: string[] = [];

  if (sharedSdgs.length > 0) {
    pros.push(`Aligns on SDG ${sharedSdgs.join(', SDG ')} target priorities.`);
  } else {
    gaps.push('No direct SDG overlap logged between program tags and opportunity SDG scope.');
  }
  if (divisionPoints === 15) {
    pros.push('Direct primary division thematic alignment.');
  }
  if (entityPoints >= 9) {
    pros.push('Non-stock non-profit / FBO entity status (GOTHG Church Incorporated, CN201503453) aligns with listed applicant type.');
  } else if (entityPoints === 6) {
    gaps.push('Opportunity prioritizes LGU/Academic lead — GOTHG may need a signed co-applicant consortium MOA.');
  } else if (explicitIneligible) {
    gaps.push('Opportunity restricts direct eligibility away from standalone non-profit applicants.');
  }
  if (progBudget > oppCeiling && oppCeiling > 0) {
    gaps.push(`Estimated program budget (₱${progBudget.toLocaleString()}) exceeds listed opportunity ceiling (₱${oppCeiling.toLocaleString()}); co-funding or phasing needed.`);
  }
  if (!['Approved', 'Active'].includes(status)) {
    gaps.push(`Program is currently "${status}" and requires director review & approval prior to external grant submission.`);
  }
  if (String(opp.source_reliability || '').includes('Verification') || String(opp.source_reliability || '').includes('Unverified')) {
    gaps.push(`Call status (${opp.source_reliability}) requires official portal verification before submission.`);
  }

  let eligibilityStatus: EligibilityStatus;
  if (explicitIneligible || score < 25) {
    eligibilityStatus = 'Ineligible';
  } else if (
    score >= 78 &&
    ['Approved', 'Active'].includes(status) &&
    !String(opp.source_reliability || '').includes('Unverified') &&
    entityPoints >= 8
  ) {
    eligibilityStatus = 'Eligible based on available criteria';
  } else if (score >= 60 && gaps.length <= 2) {
    eligibilityStatus = 'Potential match';
  } else if (String(opp.eligibility_assessment || '').includes('Further Verification') || gaps.length > 0) {
    eligibilityStatus = 'Requires further verification';
  } else {
    eligibilityStatus = 'Eligibility not yet confirmed';
  }

  return {
    programId: Number(program.id),
    programCode: String(program.program_code),
    programTitle: String(program.title),
    programStatus: status,
    primarySdg: Number(program.primary_sdg || 1),
    divisionId: Number(program.division_id),
    opportunityId: Number(opp.id),
    opportunityTitle: String(opp.title),
    funderName: String(opp.funder_name),
    fundingCategory: String(opp.funding_category || 'Institutional Grant'),
    potentialAmountPhp: oppCeiling,
    score,
    eligibilityStatus,
    breakdown: {
      sdgPoints,
      divisionPoints,
      budgetPoints,
      geoPoints,
      entityPoints,
      readinessPoints,
    },
    pros,
    gaps,
    disclaimer:
      'Compatibility score reflects explainable criteria alignment only and does NOT represent award probability, approval likelihood, or confirmed funding.',
  };
}

export function evaluateFundingMatches(params: {
  programId?: number;
  opportunityId?: number;
  limit?: number;
}): FundingMatchResult[] {
  const programs = params.programId
    ? toPlainList(db.prepare('SELECT * FROM programs WHERE id = ? AND deleted_at IS NULL').all(params.programId))
    : toPlainList(db.prepare('SELECT * FROM programs WHERE deleted_at IS NULL ORDER BY is_template ASC, id ASC').all());

  const opportunities = params.opportunityId
    ? toPlainList(db.prepare('SELECT * FROM funding_opportunities WHERE id = ?').all(params.opportunityId))
    : toPlainList(db.prepare('SELECT * FROM funding_opportunities ORDER BY id ASC').all());

  const matches: FundingMatchResult[] = [];
  for (const p of programs) {
    for (const o of opportunities) {
      matches.push(computeSingleMatch(p, o));
    }
  }
  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, params.limit ?? 60);
}

function loadVerifiedGrantContext(programId?: number | null, opportunityId?: number | null) {
  const org = toPlain(db.prepare('SELECT * FROM organizations LIMIT 1').get()) as Record<string, unknown> | undefined;
  const program = programId
    ? (toPlain(
        db
          .prepare(`
            SELECT p.*, pd.name AS division_name, pd.code AS division_code
            FROM programs p
            JOIN program_divisions pd ON pd.id = p.division_id
            WHERE p.id = ? AND p.deleted_at IS NULL
          `)
          .get(programId),
      ) as Record<string, unknown> | undefined)
    : undefined;

  const objectives = programId
    ? toPlainList(db.prepare('SELECT * FROM program_objectives WHERE program_id = ?').all(programId))
    : [];
  const indicators = programId
    ? toPlainList(db.prepare('SELECT * FROM program_indicators WHERE program_id = ?').all(programId))
    : [];
  const budgets = programId
    ? toPlainList(db.prepare('SELECT * FROM program_budgets WHERE program_id = ?').all(programId))
    : [];

  const opportunity = opportunityId
    ? (toPlain(db.prepare('SELECT * FROM funding_opportunities WHERE id = ?').get(opportunityId)) as
        | Record<string, unknown>
        | undefined)
    : undefined;

  const verifiedTotals = toPlain(
    db
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM members WHERE membership_status = 'Active') AS activeMembers,
          (SELECT COUNT(*) FROM volunteers WHERE status = 'Active') AS activeVolunteers,
          (SELECT COUNT(*) FROM programs WHERE deleted_at IS NULL AND status IN ('Active', 'Approved') AND is_template = 0) AS approvedActivePrograms,
          (SELECT COALESCE(SUM(amount_php), 0) FROM donations WHERE status = 'Verified') AS verifiedDonationsPhp
      `)
      .get(),
  );

  return {
    organization: {
      legalName: org?.legal_name || ORG_INFO.legalName,
      operatingName: org?.operating_name || ORG_INFO.operatingName,
      regNumber: org?.reg_number || ORG_INFO.regNumber,
      tagline: ORG_INFO.tagline,
      promise: ORG_INFO.promise,
      mission: org?.mission || ORG_INFO.mission,
      vision: org?.vision || ORG_INFO.vision,
      contactPerson: org?.contact_person || ORG_INFO.contactPerson,
      officeAddress: org?.office_address || ORG_INFO.officeAddress,
      contactEmail: org?.contact_email || ORG_INFO.email,
      mobilePhone: org?.mobile_phone || ORG_INFO.mobilePhone,
      whatsappNumber: org?.whatsapp_number || ORG_INFO.whatsappNumber,
      regulatoryNote: ORG_INFO.regulatoryNote,
    },
    verifiedOrganizationMetrics: verifiedTotals,
    program: program || null,
    objectives,
    indicators,
    budgets,
    opportunity: opportunity || null,
    matchAnalysis: program && opportunity ? computeSingleMatch(program, opportunity) : null,
  };
}

export function buildVerifiedGrantOutline(params: {
  docType: string;
  programId?: number | null;
  opportunityId?: number | null;
  additionalNotes?: string;
}): { title: string; contentMarkdown: string } {
  const ctx = loadVerifiedGrantContext(params.programId, params.opportunityId);
  const p = ctx.program as Record<string, any> | null;
  const o = ctx.opportunity as Record<string, any> | null;
  const sdgSpec = p ? SDG_GOALS.find((g) => g.sdgNumber === Number(p.primary_sdg)) : undefined;
  const divSpec = p ? PROGRAM_DIVISIONS.find((d) => d.id === Number(p.division_id)) : undefined;

  const title = `${params.docType}${p ? ` — ${p.title}` : ''}${o ? ` (${o.funder_name})` : ''}`;

  const budgetRows =
    ctx.budgets.length > 0
      ? ctx.budgets
          .map(
            (b: any) =>
              `- ${b.line_item} (${b.category}): Planned ₱${Number(b.planned_php || 0).toLocaleString()} | Allocated ₱${Number(b.allocated_php || 0).toLocaleString()} | Status: ${b.status}`,
          )
          .join('\n')
      : `- [VERIFICATION REQUIRED: Detailed line-item budget needed; estimated ceiling ₱${Number(p?.estimated_budget_php || p?.budget_php || 0).toLocaleString()}]`;

  const indicatorRows =
    ctx.indicators.length > 0
      ? ctx.indicators
          .map(
            (ind: any) =>
              `- ${ind.indicator_name}: Planned Target ${ind.planned_target} ${ind.unit} | Reported ${ind.reported_value} | Verified ${ind.verified_value} (${ind.verification_status})`,
          )
          .join('\n')
      : `- ${p?.impact_indicators || '[VERIFICATION REQUIRED: Define baseline and target indicators]'}`;

  const lines = [
    `# ${title}`,
    `**Document Status:** DRAFT — PENDING HUMAN REVIEW & AUTHORIZED SIGN-OFF`,
    `**Legal Applicant:** ${ctx.organization.legalName} (DBA: ${ctx.organization.operatingName})`,
    `**Registration Number:** ${ctx.organization.regNumber}`,
    `**Contact Person:** ${ctx.organization.contactPerson}`,
    `**Office Address:** ${ctx.organization.officeAddress}`,
    `**Official Contact:** ${ctx.organization.contactEmail} · Mobile/WhatsApp: ${ctx.organization.mobilePhone}`,
    '',
    `> **Zero-Fabrication Notice:** This draft is assembled strictly from verified database records. Any field marked \`[VERIFICATION REQUIRED]\` must be verified and completed with factual documentation by an authorized officer before external submission.`,
    '',
    `## 1. Organizational Background`,
    `- **Mission:** ${ctx.organization.mission}`,
    `- **Vision:** ${ctx.organization.vision}`,
    `- **Verified Baseline Records (Current DB):** Active Members: ${(ctx.verifiedOrganizationMetrics as any).activeMembers ?? 0} | Active Volunteers: ${(ctx.verifiedOrganizationMetrics as any).activeVolunteers ?? 0} | Approved Operational Programs: ${(ctx.verifiedOrganizationMetrics as any).approvedActivePrograms ?? 0} | Verified Donations: ₱${Number((ctx.verifiedOrganizationMetrics as any).verifiedDonationsPhp ?? 0).toLocaleString()}`,
    `- **Legal Compliance:** ${ctx.organization.regulatoryNote}`,
    '',
    `## 2. Target Opportunity & Alignment`,
    o
      ? [
          `- **Funder:** ${o.funder_name}`,
          `- **Program / Call:** ${o.official_program_name || o.title}`,
          `- **Category:** ${o.funding_category} · **Ceiling:** ${o.funding_range_text || `₱${Number(o.potential_amount_php || 0).toLocaleString()}`}`,
          `- **Source Reliability:** ${o.source_reliability} (Last Verified: ${o.verification_date || 'Pending'})`,
          `- **Eligibility Assessment:** ${o.eligibility_assessment}`,
          `- **Required Documents:** ${o.required_documents}`,
          ctx.matchAnalysis
            ? `- **Criteria Match Score:** ${ctx.matchAnalysis.score}/100 (${ctx.matchAnalysis.eligibilityStatus}) — ${ctx.matchAnalysis.disclaimer}`
            : '',
        ]
          .filter(Boolean)
          .join('\n')
      : `- [VERIFICATION REQUIRED: Select target institutional funding opportunity and verify active call guidelines]`,
    '',
    `## 3. Program Narrative & SDG Alignment`,
    p
      ? [
          `- **Program Code & Title:** ${p.program_code} — ${p.title}`,
          `- **Lead Division:** ${divSpec?.name || p.division_name}`,
          `- **Primary UN SDG:** SDG ${p.primary_sdg}${sdgSpec ? ` (${sdgSpec.title})` : ''} · **All Aligned SDGs:** ${p.sdg_numbers_json}`,
          `- **Geographic Coverage:** ${p.geographic_coverage}`,
          `- **Target Beneficiaries:** ${p.target_beneficiaries}`,
          `- **Executive Summary:** ${p.executive_summary || p.description}`,
          `- **Community Needs:** ${p.community_needs || '[VERIFICATION REQUIRED: Attach barangay/community baseline consultation notes]'}`,
          `- **Objectives:** ${p.objectives}`,
          `- **Expected Outputs:** ${p.expected_outputs || '[VERIFICATION REQUIRED]'}`,
          `- **Expected Outcomes:** ${p.expected_outcomes || '[VERIFICATION REQUIRED]'}`,
        ].join('\n')
      : `- [VERIFICATION REQUIRED: Link an approved or candidate GOTHG program from the SDG catalog]`,
    '',
    `## 4. Measurable Impact Indicators & M&E Plan`,
    indicatorRows,
    `- **M&E Methodology:** ${p?.me_framework || '[VERIFICATION REQUIRED: Specify data collection cadence and RA 10173 privacy safeguards]'}`,
    '',
    `## 5. Planned Budget Breakdown`,
    budgetRows,
    '',
    `## 6. Sustainability, Risks & Required Sign-Offs`,
    `- **Sustainability Strategy:** ${p?.sustainability_strategy || '[VERIFICATION REQUIRED]'}`,
    `- **Risk & Safeguards:** ${p?.risk_assessment || '[VERIFICATION REQUIRED]'}`,
    `- **Required Internal Approvals:** ${p?.required_approvals || 'Program Director, Finance Officer, Executive Director'}`,
    params.additionalNotes ? `\n## 7. Officer Drafting Notes\n${params.additionalNotes}` : '',
    '',
    `---`,
    `*Prepared for internal review by ${ctx.organization.legalName}. Not an approved submission until signed by an authorized Executive Officer.*`,
  ];

  return { title, contentMarkdown: lines.filter((l) => l !== undefined).join('\n') };
}

export async function generateAiGrantDocument(params: {
  user: AuthenticatedUser;
  docType: string;
  programId?: number | null;
  opportunityId?: number | null;
  additionalNotes?: string;
  ipAddress?: string;
}) {
  if (!GRANT_DOCUMENT_TYPES.includes(params.docType as any)) {
    throw new Error('Unsupported grant document type.');
  }

  const aiStatus = getAIProviderStatus();
  if (!aiStatus.anyProviderConfigured) {
    throw new Error(
      'AI provider is not configured. Configure GEMINI_API_KEY or OPENAI_API_KEY in server environment secrets, or use the Verified DB Pre-Draft Generator.',
    );
  }

  const ctx = loadVerifiedGrantContext(params.programId, params.opportunityId);
  const systemInstruction = [
    `You are an ethical institutional grant writer for ${ORG_INFO.legalName} (DBA: ${ORG_INFO.operatingName}, Reg. No. ${ORG_INFO.regNumber}).`,
    `STRICT ZERO-FABRICATION RULES:`,
    `1. Use ONLY factual details from the provided verified database context JSON.`,
    `2. NEVER invent past beneficiary totals, fabricated historical financial figures, fake awards, or unconfirmed partnerships (including OpenAI, UN, or government agencies).`,
    `3. If required information (such as audited financial statements, barangay baseline figures, or specific call dates) is missing from the context, insert an explicit "[VERIFICATION REQUIRED: <what is needed>]" placeholder.`,
    `4. Mark the document clearly as "DRAFT — SUBJECT TO HUMAN REVIEW AND EXECUTIVE AUTHORIZATION".`,
    `5. Format cleanly in Markdown appropriate for a formal "${params.docType}".`,
  ].join('\n');

  const userPrompt = [
    `Document Type Requested: ${params.docType}`,
    `Authoring Officer: ${params.user.fullName} (${params.user.roles.join(', ')})`,
    params.additionalNotes ? `Officer Instructions: ${params.additionalNotes}` : '',
    `Verified Database Context (JSON):`,
    JSON.stringify(ctx, null, 2),
  ]
    .filter(Boolean)
    .join('\n\n');

  let contentMarkdown = '';
  let provider = aiStatus.activeProvider;
  let modelName = aiStatus.activeModel;

  if (aiStatus.activeProvider === 'openai' && aiStatus.openaiConfigured) {
    modelName = aiStatus.activeModel.startsWith('gpt-') ? aiStatus.activeModel : 'gpt-4o-mini';
    provider = 'openai';
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!resp.ok) {
      throw new Error(`OpenAI provider error (${resp.status}).`);
    }
    const data = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
    contentMarkdown = data.choices?.[0]?.message?.content?.trim() || '';
  } else {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    provider = 'gemini';
    modelName = aiStatus.activeModel.startsWith('gemini-') ? aiStatus.activeModel : 'gemini-4-hydrogen';
    const response = await ai.models.generateContent({
      model: modelName,
      contents: userPrompt,
      config: { systemInstruction },
    });
    contentMarkdown = (response.text || '').trim();
  }

  if (!contentMarkdown) {
    throw new Error('AI provider returned an empty grant draft.');
  }

  const programTitle = (ctx.program as any)?.title;
  const funderName = (ctx.opportunity as any)?.funder_name;
  const title = `${params.docType}${programTitle ? ` — ${programTitle}` : ''}${funderName ? ` (${funderName})` : ''}`;

  const info = db
    .prepare(`
      INSERT INTO grant_documents (
        doc_type, title, program_id, opportunity_id, content_markdown,
        verification_status, generated_by_ai, provider, model_name, created_by
      ) VALUES (?, ?, ?, ?, ?, 'Draft', 1, ?, ?, ?)
    `)
    .run(
      params.docType,
      title,
      params.programId ?? null,
      params.opportunityId ?? null,
      contentMarkdown,
      provider,
      modelName,
      params.user.id,
    );

  const docId = Number(info.lastInsertRowid);
  logAuditEvent({
    actorUserId: params.user.id,
    actorEmail: params.user.email,
    action: 'AI_GRANT_DOCUMENT_DRAFTED',
    targetType: 'grant_document',
    targetId: docId,
    approvalStatus: 'Draft',
    evidence: { docType: params.docType, provider, modelName },
    ipAddress: params.ipAddress,
  });

  return { id: docId, title, contentMarkdown, verificationStatus: 'Draft', provider, modelName };
}
