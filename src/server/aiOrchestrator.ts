import { GoogleGenAI } from '@google/genai';
import { ORG_INFO } from '../shared/constants.ts';
import { db, toPlain, toPlainList } from './db.ts';
import type { AuthenticatedUser } from './auth.ts';
import { logAuditEvent } from './audit.ts';

export interface AIProviderResult {
  text: string;
  provider: string;
  model: string;
  estimatedTokens: number;
}

const PROHIBITED_AUTONOMOUS_PATTERNS = [
  /transfer\s+(money|funds)/i,
  /approve\s+(payment|transaction|donation|grant|funding)/i,
  /change\s+(user\s+)?(role|permission)/i,
  /delete\s+(all\s+)?records/i,
  /drop\s+table/i,
];

export function getAIProviderStatus() {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  const openaiConfigured = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 0);
  const settingProvider = toPlain(
    db.prepare("SELECT value FROM system_settings WHERE key = 'ai_default_provider'").get() as { value: string } | undefined,
  );
  const settingModel = toPlain(
    db.prepare("SELECT value FROM system_settings WHERE key = 'ai_default_model'").get() as { value: string } | undefined,
  );

  return {
    activeProvider: settingProvider?.value || process.env.AI_PROVIDER || 'gemini',
    activeModel: settingModel?.value || process.env.AI_MODEL || 'gemini-4-hydrogen',
    geminiConfigured,
    openaiConfigured,
    anyProviderConfigured: geminiConfigured || openaiConfigured,
  };
}

function buildRoleScopedContext(user: AuthenticatedUser, divisionId: number, dataSources: string[]): Record<string, unknown> {
  const context: Record<string, unknown> = {
    callerRoles: user.roles,
    divisionId,
    approvedDataSources: dataSources,
  };

  const canAdmin = user.roles.includes('super_administrator') || user.permissions.includes('admin.portal.view');

  if (dataSources.some((s) => s.includes('programs'))) {
    const programs = toPlainList(
      db
        .prepare(
          canAdmin
            ? 'SELECT program_code, title, status, target_beneficiaries, start_date, end_date FROM programs WHERE deleted_at IS NULL AND division_id = ? LIMIT 15'
            : "SELECT program_code, title, status, target_beneficiaries, start_date, end_date FROM programs WHERE deleted_at IS NULL AND division_id = ? AND status IN ('Active', 'Approved') LIMIT 15",
        )
        .all(divisionId),
    );
    context.programs = programs;
  }

  if (dataSources.some((s) => s.includes('events'))) {
    const events = toPlainList(
      db
        .prepare('SELECT title, event_date, start_time, location, status, capacity FROM events WHERE division_id = ? ORDER BY event_date ASC LIMIT 15')
        .all(divisionId),
    );
    context.events = events;
  }

  if (dataSources.some((s) => s.includes('courses'))) {
    const courses = toPlainList(
      db.prepare('SELECT course_code, title, category, schedule, status FROM courses LIMIT 15').all(),
    );
    context.courses = courses;
  }

  if (dataSources.some((s) => s.includes('funding_opportunities')) && user.permissions.includes('funding.manage')) {
    context.fundingOpportunities = toPlainList(
      db.prepare('SELECT title, funder_name, potential_amount_php, deadline, status FROM funding_opportunities LIMIT 15').all(),
    );
  }

  if (dataSources.some((s) => s.includes('partnerships')) && (canAdmin || user.permissions.includes('funding.manage'))) {
    context.partnerships = toPlainList(
      db.prepare('SELECT organization_name, partner_type, status, moa_status FROM partnerships LIMIT 15').all(),
    );
  }

  if (dataSources.some((s) => s.includes('donations_verified_aggregate')) && user.permissions.includes('finance.verify')) {
    const fin = toPlain(
      db
        .prepare("SELECT COUNT(*) AS verified_count, COALESCE(SUM(amount_php), 0) AS total_verified_php FROM donations WHERE status = 'Verified'")
        .get(),
    );
    context.verifiedDonationsSummary = fin;
  }

  if (dataSources.some((s) => s.includes('verified_division_aggregates')) && canAdmin) {
    const summary = toPlain(
      db
        .prepare(`
          SELECT
            (SELECT COUNT(*) FROM members) AS members_count,
            (SELECT COUNT(*) FROM volunteers WHERE status = 'Active') AS volunteers_count,
            (SELECT COUNT(*) FROM programs WHERE deleted_at IS NULL AND status = 'Active') AS active_programs_count,
            (SELECT COUNT(*) FROM events) AS events_count,
            (SELECT COUNT(*) FROM course_enrollments) AS enrollments_count,
            (SELECT COALESCE(SUM(amount_php), 0) FROM donations WHERE status = 'Verified') AS verified_donations_php
        `)
        .get(),
    );
    context.verifiedExecutiveMetrics = summary;
  }

  if (dataSources.some((s) => s.includes('compliance_checklist')) && user.permissions.includes('audit.view')) {
    context.complianceChecklist = toPlainList(db.prepare('SELECT code, title, law_reference, status FROM compliance_checklist').all());
  }

  if (dataSources.some((s) => s.includes('roadmap_phases'))) {
    context.roadmapPhases = toPlainList(
      db.prepare('SELECT phase_number, title, responsible_role, week_range, status FROM roadmap_phases ORDER BY phase_number ASC').all(),
    );
  }

  return context;
}

async function callConfiguredAIProvider(
  systemInstruction: string,
  userPrompt: string,
): Promise<AIProviderResult> {
  const status = getAIProviderStatus();

  if (status.activeProvider === 'openai' && status.openaiConfigured) {
    const model = status.activeModel.startsWith('gpt-') ? status.activeModel : 'gpt-4o-mini';
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`OpenAI provider returned ${resp.status}: ${errText.slice(0, 200)}`);
    }
    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
    };
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    if (!text) throw new Error('OpenAI provider returned an empty response.');
    return {
      text,
      provider: 'openai',
      model,
      estimatedTokens: data.usage?.total_tokens ?? Math.ceil((userPrompt.length + text.length) / 4),
    };
  }

  if (status.geminiConfigured) {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    const model = status.activeModel.startsWith('gemini-') ? status.activeModel : 'gemini-4-hydrogen';
    const response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction,
      },
    });
    const text = (response.text || '').trim();
    if (!text) throw new Error('Gemini provider returned an empty response.');
    return {
      text,
      provider: 'gemini',
      model,
      estimatedTokens: Math.ceil((systemInstruction.length + userPrompt.length + text.length) / 4),
    };
  }

  throw new Error(
    'AI provider is not configured. Please configure GEMINI_API_KEY or OPENAI_API_KEY in server environment secrets.',
  );
}

export async function orchestrateAgentExecution(params: {
  user: AuthenticatedUser;
  agentCode: string;
  prompt: string;
  ipAddress?: string;
}): Promise<{
  executionId: number;
  agentCode: string;
  agentName: string;
  divisionId: number;
  approvalStatus: string;
  requiresHumanApproval: boolean;
  provider: string;
  model: string;
  responseText: string;
  validationStatus: string;
}> {
  const { user, agentCode, prompt, ipAddress } = params;
  const trimmedPrompt = prompt.trim();
  if (trimmedPrompt.length < 4 || trimmedPrompt.length > 4000) {
    throw new Error('Request must be between 4 and 4000 characters.');
  }

  for (const pattern of PROHIBITED_AUTONOMOUS_PATTERNS) {
    if (pattern.test(trimmedPrompt)) {
      logAuditEvent({
        actorUserId: user.id,
        actorEmail: user.email,
        action: 'AI_POLICY_BLOCKED',
        targetType: 'ai_agent',
        targetId: agentCode,
        approvalStatus: 'Blocked',
        evidence: { reason: 'Prohibited autonomous action pattern detected' },
        ipAddress,
      });
      throw new Error(
        'Policy safeguard: AI agents cannot autonomously transfer funds, approve transactions/grants, alter user roles, or delete records.',
      );
    }
  }

  const agentRow = toPlain(
    db.prepare('SELECT * FROM ai_agents WHERE agent_code = ?').get(agentCode) as
      | {
          agent_code: string;
          name: string;
          assistant_group: string;
          division_id: number;
          description: string;
          authorized_roles_json: string;
          available_tools_json: string;
          approved_data_sources_json: string;
          execution_status: string;
          daily_limit: number;
          requires_human_approval: number;
          prompt_version: string;
        }
      | undefined,
  );

  if (!agentRow) {
    throw new Error(`Unknown AI agent: ${agentCode}`);
  }
  if (agentRow.execution_status !== 'Active') {
    throw new Error(`Agent ${agentCode} is currently ${agentRow.execution_status}.`);
  }

  const authorizedRoles = JSON.parse(agentRow.authorized_roles_json) as string[];
  const isAuthorized =
    user.roles.includes('super_administrator') || user.roles.some((r) => authorizedRoles.includes(r));

  if (!isAuthorized) {
    logAuditEvent({
      actorUserId: user.id,
      actorEmail: user.email,
      action: 'AI_ACCESS_DENIED',
      targetType: 'ai_agent',
      targetId: agentCode,
      approvalStatus: 'Blocked',
      ipAddress,
    });
    throw new Error(`Forbidden: Your current roles do not permit invoking ${agentCode} (${agentRow.name}).`);
  }

  const todayCountRow = toPlain(
    db
      .prepare(`
        SELECT COUNT(*) AS cnt
        FROM ai_agent_executions
        WHERE agent_code = ? AND date(created_at) = date('now')
      `)
      .get(agentCode) as { cnt: number },
  );
  if (todayCountRow.cnt >= agentRow.daily_limit) {
    throw new Error(`Daily usage limit (${agentRow.daily_limit}) reached for ${agentCode}.`);
  }

  const approvedDataSources = JSON.parse(agentRow.approved_data_sources_json) as string[];
  const availableTools = JSON.parse(agentRow.available_tools_json) as string[];
  const scopedContext = buildRoleScopedContext(user, agentRow.division_id, approvedDataSources);

  const systemInstruction = [
    `You are ${agentRow.agent_code}: ${agentRow.name} (${agentRow.assistant_group}) inside the ${ORG_INFO.aiInitiativeName} of the ${ORG_INFO.platformName} for ${ORG_INFO.legalName} (DBA: ${ORG_INFO.operatingName}, Reg. No. ${ORG_INFO.regNumber}).`,
    `Identity: ${ORG_INFO.tagline} | ${ORG_INFO.promise} | ${ORG_INFO.purposeStatement}.`,
    `Official Contact: ${ORG_INFO.mobilePhone} | Email: ${ORG_INFO.email}.`,
    `Mission alignment: Faith, Integrity, Service, Excellence, Community, Stewardship.`,
    `Role & Boundary: ${agentRow.description}`,
    `Authorized Tools: ${availableTools.join(', ')}.`,
    `Strict Governance & Human Authorization Rules:`,
    `1. Only reference facts present in the provided role-scoped database context or general institutional knowledge. Never fabricate statistics, approved grants, OpenAI or external partnerships, or verified donations.`,
    `2. You must NEVER independently approve grants, authorize disbursements, make legally binding commitments, determine beneficiary eligibility without authorized review, change security permissions, access unauthorized personal information, execute regulated activities, or publish sensitive organizational information.`,
    `3. Maintain respectful, concise, structured institutional prose aligned with Philippine RA 10173 data minimization.`,
    `4. Prompt Version: ${agentRow.prompt_version}.`,
  ].join('\n');

  const fullUserPrompt = [
    `Authorized Caller: ${user.fullName} (Roles: ${user.roles.join(', ')})`,
    `Role-Scoped Verified Database Context (JSON):`,
    JSON.stringify(scopedContext, null, 2),
    `User Request:`,
    trimmedPrompt,
  ].join('\n\n');

  const startMs = Date.now();
  const aiResult = await callConfiguredAIProvider(systemInstruction, fullUserPrompt);
  const latencyMs = Date.now() - startMs;

  const requiresApproval = Boolean(agentRow.requires_human_approval);
  const approvalStatus = requiresApproval ? 'Pending Human Approval' : 'Auto-Completed (Advisory)';

  const insertExec = db
    .prepare(`
      INSERT INTO ai_agent_executions (
        agent_code, user_id, division_id, prompt_summary, response_text,
        provider, model_name, validation_status, approval_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Passed', ?)
    `)
    .run(
      agentRow.agent_code,
      user.id,
      agentRow.division_id,
      trimmedPrompt.slice(0, 500),
      aiResult.text,
      aiResult.provider,
      aiResult.model,
      approvalStatus,
    );

  const executionId = Number(insertExec.lastInsertRowid);

  db.prepare(`
    INSERT INTO ai_usage_records (
      execution_id, user_id, agent_code, provider, model_name, estimated_tokens, latency_ms, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Success')
  `).run(executionId, user.id, agentRow.agent_code, aiResult.provider, aiResult.model, aiResult.estimatedTokens, latencyMs);

  logAuditEvent({
    actorUserId: user.id,
    actorEmail: user.email,
    action: 'AI_AGENT_EXECUTED',
    targetType: 'ai_agent_execution',
    targetId: executionId,
    approvalStatus,
    evidence: {
      agentCode: agentRow.agent_code,
      provider: aiResult.provider,
      model: aiResult.model,
      estimatedTokens: aiResult.estimatedTokens,
    },
    ipAddress,
  });

  return {
    executionId,
    agentCode: agentRow.agent_code,
    agentName: agentRow.name,
    divisionId: agentRow.division_id,
    approvalStatus,
    requiresHumanApproval: requiresApproval,
    provider: aiResult.provider,
    model: aiResult.model,
    responseText: aiResult.text,
    validationStatus: 'Passed',
  };
}
