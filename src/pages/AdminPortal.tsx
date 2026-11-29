import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  Database,
  Download,
  FileLock2,
  FolderKanban,
  Globe,
  Landmark,
  Layers,
  ListChecks,
  Milestone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  AI_AGENTS_CATALOG,
  AI_INNOVATION_MODULES,
  ORG_INFO,
  PROGRAM_DIVISIONS,
} from '../shared/constants';
import type { AuthUserSummary } from '../components/HeaderFooter';
import { AdminSdgWorkspace } from '../components/AdminSdgWorkspace';
import { AdminProjectBoard } from '../components/AdminProjectBoard';
import { AdminFundingGrantStudio } from '../components/AdminFundingGrantStudio';
import { AdminImpactDashboard } from '../components/AdminImpactDashboard';

interface AdminPortalProps {
  user: AuthUserSummary;
  onSwitchToMember: () => void;
}

type AdminTab =
  | 'overview'
  | 'sdg-catalog'
  | 'projects'
  | 'divisions'
  | 'events'
  | 'finance'
  | 'funding'
  | 'sdg-impact'
  | 'ai'
  | 'vault'
  | 'governance'
  | 'roadmap';

export function AdminPortal({ user, onSwitchToMember }: AdminPortalProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<any>(null);
  const [programs, setPrograms] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [volunteersData, setVolunteersData] = useState<any>({ volunteers: [], assignments: [], hours: [] });
  const [financeData, setFinanceData] = useState<any>({ donations: [], campaigns: [], financialRecords: [], totals: {} });
  const [fundingData, setFundingData] = useState<any>({ opportunities: [], applications: [], partnerships: [] });
  const [aiData, setAiData] = useState<{ agents: any[]; providerStatus: any; executions: any[]; usageSummary: any }>({
    agents: [],
    providerStatus: null,
    executions: [],
    usageSummary: {},
  });
  const [vaultDocs, setVaultDocs] = useState<any[]>([]);
  const [usersData, setUsersData] = useState<{ users: any[]; roles: any[] }>({ users: [], roles: [] });
  const [auditData, setAuditData] = useState<any>({ logs: [], checklist: [], dataSubjectRequests: [], incidents: [] });
  const [roadmapData, setRoadmapData] = useState<{ phases: any[]; releaseGates: any[] }>({ phases: [], releaseGates: [] });
  const [mediaManage, setMediaManage] = useState<{ announcements: any[]; mediaAssets: any[] }>({ announcements: [], mediaAssets: [] });
  const [pastoralRecords, setPastoralRecords] = useState<any[]>([]);
  const [assistanceData, setAssistanceData] = useState<{ assistanceRequests: any[]; beneficiaries: any[] }>({ assistanceRequests: [], beneficiaries: [] });
  const [coursesList, setCoursesList] = useState<any[]>([]);

  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [boardProgramId, setBoardProgramId] = useState<number | null>(null);

  // Forms
  const [progForm, setProgForm] = useState({ title: '', divisionId: 1, description: '', objectives: '', targetBeneficiaries: '', budgetPhp: '0', fundingSource: 'General Stewardship' });
  const [eventForm, setEventForm] = useState({ title: '', divisionId: 1, eventDate: '', startTime: '09:00', location: '', description: '', capacity: '100' });
  const [certForm, setCertForm] = useState({ recipientName: '', recipientEmail: '', title: '' });
  const [courseForm, setCourseForm] = useState({ title: '', category: 'Christian Education', instructorName: '', schedule: '', description: '' });
  const [annForm, setAnnForm] = useState({ title: '', body: '', divisionId: 5 });
  const [campForm, setCampForm] = useState({ title: '', divisionId: 1, category: 'General Fund', goalAmountPhp: '100000', isRestricted: false, description: '' });

  // AI Orchestrator form
  const [selectedAgent, setSelectedAgent] = useState('AI-001');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiLatestOutput, setAiLatestOutput] = useState<any>(null);

  // Vault upload form
  const [docForm, setDocForm] = useState({ title: '', category: 'Program Report', divisionId: 1, isPublic: false, originalFilename: '', mimeType: '', base64Content: '' });

  // Incident form
  const [incidentForm, setIncidentForm] = useState({ title: '', severity: 'Low', description: '' });

  // Organization & Contact Settings form
  const [orgForm, setOrgForm] = useState<{
    contactPerson: string;
    officeAddress: string;
    contactEmail: string;
    mobilePhone: string;
    whatsappNumber: string;
  }>({
    contactPerson: ORG_INFO.contactPerson,
    officeAddress: ORG_INFO.officeAddress,
    contactEmail: ORG_INFO.email,
    mobilePhone: ORG_INFO.mobilePhone,
    whatsappNumber: ORG_INFO.whatsappNumber,
  });

  const hasPerm = (key: string) => user.roles.includes('super_administrator') || user.permissions.includes(key);

  const loadAllForTab = (activeTab: AdminTab) => {
    apiFetch<any>('/api/admin/dashboard').then(setDashboard).catch(() => {});
    if (activeTab === 'divisions' || activeTab === 'overview' || activeTab === 'sdg-catalog' || activeTab === 'projects' || activeTab === 'funding') {
      apiFetch<{ programs: any[] }>('/api/programs').then((d) => setPrograms(d.programs)).catch(() => {});
    }
    if (activeTab === 'divisions' || activeTab === 'overview') {
      apiFetch<{ courses: any[] }>('/api/public/courses').then((d) => setCoursesList(d.courses)).catch(() => {});
      apiFetch<any>('/api/media/manage').then(setMediaManage).catch(() => {});
      if (hasPerm('ministries.pastoral.view')) {
        apiFetch<{ prayerRequests: any[] }>('/api/prayer-requests').then((d) => setPastoralRecords(d.prayerRequests)).catch(() => {});
      }
      if (hasPerm('outreach.beneficiaries.manage')) {
        apiFetch<any>('/api/assistance-requests').then(setAssistanceData).catch(() => {});
      }
    }
    if (activeTab === 'events') {
      apiFetch<{ events: any[] }>('/api/public/events').then((d) => setEvents(d.events)).catch(() => {});
      if (hasPerm('volunteers.manage')) {
        apiFetch<any>('/api/volunteers').then(setVolunteersData).catch(() => {});
      }
    }
    if (activeTab === 'finance' && hasPerm('finance.record')) {
      apiFetch<any>('/api/finance/ledger').then(setFinanceData).catch(() => {});
    }
    if (activeTab === 'funding' && hasPerm('funding.manage')) {
      apiFetch<any>('/api/funding/command-center').then(setFundingData).catch(() => {});
      apiFetch<any>('/api/ai/agents')
        .then((d) => setAiData((prev) => ({ ...prev, agents: d.agents, providerStatus: d.providerStatus })))
        .catch(() => {});
    }
    if (activeTab === 'ai') {
      apiFetch<any>('/api/ai/agents')
        .then((d) => setAiData((prev) => ({ ...prev, agents: d.agents, providerStatus: d.providerStatus })))
        .catch(() => {});
      apiFetch<any>('/api/ai/executions')
        .then((d) => setAiData((prev) => ({ ...prev, executions: d.executions, usageSummary: d.usageSummary })))
        .catch(() => {});
    }
    if (activeTab === 'vault') {
      apiFetch<{ documents: any[] }>('/api/documents').then((d) => setVaultDocs(d.documents)).catch(() => {});
    }
    if (activeTab === 'governance') {
      if (hasPerm('users.manage')) apiFetch<any>('/api/admin/users').then(setUsersData).catch(() => {});
      if (hasPerm('audit.view')) apiFetch<any>('/api/admin/audit-logs').then(setAuditData).catch(() => {});
      apiFetch<{ organization: any }>('/api/admin/organization')
        .then((res) => {
          if (res.organization) {
            setOrgForm({
              contactPerson: res.organization.contact_person || ORG_INFO.contactPerson,
              officeAddress: res.organization.office_address || ORG_INFO.officeAddress,
              contactEmail: res.organization.contact_email || ORG_INFO.email,
              mobilePhone: res.organization.mobile_phone || ORG_INFO.mobilePhone,
              whatsappNumber: res.organization.whatsapp_number || ORG_INFO.whatsappNumber,
            });
          }
        })
        .catch(() => {});
    }
    if (activeTab === 'roadmap') {
      apiFetch<any>('/api/admin/roadmap').then(setRoadmapData).catch(() => {});
    }
  };

  useEffect(() => {
    setAlert(null);
    loadAllForTab(tab);
  }, [tab]);

  const handleSeedStarterPrograms = async () => {
    setAlert(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/admin/seed-starter-programs', { method: 'POST' });
      setAlert({ type: 'success', text: res.message });
      loadAllForTab(tab);
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

  const handleCreateProgram = async (e: FormEvent) => {
    e.preventDefault();
    setAlert(null);
    try {
      await apiFetch('/api/programs', { method: 'POST', body: JSON.stringify({ ...progForm, budgetPhp: Number(progForm.budgetPhp) }) });
      setProgForm({ title: '', divisionId: 1, description: '', objectives: '', targetBeneficiaries: '', budgetPhp: '0', fundingSource: 'General Stewardship' });
      setAlert({ type: 'success', text: 'Program created in Pending Approval status.' });
      loadAllForTab('divisions');
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

  const handleInvokeAI = async (e: FormEvent) => {
    e.preventDefault();
    setAlert(null);
    setAiLoading(true);
    try {
      const res = await apiFetch<any>('/api/ai/orchestrate', {
        method: 'POST',
        body: JSON.stringify({ agentCode: selectedAgent, prompt: aiPrompt }),
      });
      setAiLatestOutput(res);
      setAiPrompt('');
      loadAllForTab('ai');
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setAiLoading(false);
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setDocForm((prev) => ({
        ...prev,
        originalFilename: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64Content: String(reader.result || ''),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUploadVaultDoc = async (e: FormEvent) => {
    e.preventDefault();
    setAlert(null);
    try {
      await apiFetch('/api/documents', { method: 'POST', body: JSON.stringify(docForm) });
      setDocForm({ title: '', category: 'Program Report', divisionId: 1, isPublic: false, originalFilename: '', mimeType: '', base64Content: '' });
      setAlert({ type: 'success', text: 'Document stored in private vault with SHA-256 checksum.' });
      loadAllForTab('vault');
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

  const handleSignedDownload = async (docId: number) => {
    try {
      const { signedUrl } = await apiFetch<{ signedUrl: string }>(`/api/documents/${docId}/sign`, { method: 'POST' });
      window.location.href = signedUrl;
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof Layers }> = [
    { id: 'overview', label: 'Overview', icon: Layers },
    { id: 'sdg-catalog', label: 'SDG Program Catalog', icon: Globe },
    { id: 'projects', label: 'Project Kanban & Budget', icon: ListChecks },
    { id: 'divisions', label: 'Six Divisions & Ministries', icon: FolderKanban },
    { id: 'events', label: 'Events & Volunteers', icon: Users },
    { id: 'finance', label: 'Donations & Finance', icon: Landmark },
    { id: 'funding', label: 'Funding & Grant Studio', icon: Database },
    { id: 'sdg-impact', label: 'SDG Impact & Exports', icon: BarChart3 },
    { id: 'ai', label: 'AI Innovation Network', icon: Bot },
    { id: 'vault', label: 'Private Document Vault', icon: FileLock2 },
    { id: 'governance', label: 'RBAC, Audit & RA 10173', icon: ShieldAlert },
    { id: 'roadmap', label: '12-Phase Roadmap & Reports', icon: Milestone },
  ];

  const m = dashboard?.metrics || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0C2D58]/10 pb-5">
        <div className="min-w-0">
          <p className="break-words text-xs font-semibold tracking-wider text-[#0B6B2B]">
            {ORG_INFO.legalName} · Reg. No. {ORG_INFO.regNumber} · {ORG_INFO.platformName} ({user.roles.join(', ')})
          </p>
          <h1 className="mt-1 font-serif text-[clamp(1.5rem,5vw,2rem)] leading-tight font-bold text-[#0C2D58]">
            Organizational Operations &amp; Governance
          </h1>
        </div>
        <button
          type="button"
          onClick={onSwitchToMember}
          className="w-full sm:w-auto rounded-lg border border-[#0C2D58]/20 bg-white px-4 py-2 text-xs font-semibold text-[#0C2D58] hover:bg-[#0C2D58]/5"
        >
          Switch to Member Portal
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Sidebar */}
        <aside className="min-w-0 lg:col-span-3">
          <nav className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#0C2D58]/12 bg-white p-2 sm:grid-cols-3 lg:grid-cols-1 lg:gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full min-w-0 items-center gap-2 rounded-lg px-2.5 py-2.5 text-left text-xs font-semibold transition-colors lg:gap-2.5 lg:px-3 ${
                    active ? 'bg-[#0B6B2B] text-white' : 'text-[#0C2D58] hover:bg-[#F9F5E6]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="min-w-0 space-y-6 lg:col-span-9">
          {alert && (
            <div
              className={`rounded-lg border px-4 py-3 text-sm ${
                alert.type === 'success'
                  ? 'border-[#0B6B2B]/30 bg-[#0B6B2B]/10 text-[#0B6B2B]'
                  : 'border-red-300 bg-red-50 text-red-800'
              }`}
            >
              {alert.text}
            </div>
          )}

          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                {[
                  { label: 'Total Members', value: m.totalMembers ?? 0 },
                  { label: 'Active Volunteers', value: m.activeVolunteers ?? 0 },
                  { label: 'Active Programs', value: m.activePrograms ?? 0 },
                  { label: 'Upcoming Events', value: m.upcomingEvents ?? 0 },
                  { label: 'Total Registrations', value: m.totalRegistrations ?? 0 },
                  { label: 'Assistance Requests', value: m.assistanceRequests ?? 0 },
                  { label: 'Course Enrollments', value: m.educationEnrollments ?? 0 },
                  { label: 'Verified Donations', value: `₱${Number(m.verifiedDonationsPhp ?? 0).toLocaleString()}` },
                  { label: 'Pending Donations', value: `₱${Number(m.pendingDonationsPhp ?? 0).toLocaleString()}` },
                  { label: 'Funding Applications', value: m.fundingApplications ?? 0 },
                  { label: 'Partnerships', value: m.partnershipRecords ?? 0 },
                  { label: 'AI Executions (Pending)', value: `${m.aiExecutions ?? 0} (${m.pendingAiApprovals ?? 0})` },
                ].map((kpi) => (
                  <div key={kpi.label} className="min-w-0 rounded-xl border border-[#0C2D58]/12 bg-white p-3.5 sm:p-4">
                    <p className="text-xs text-[#0C2D58]/70">{kpi.label}</p>
                    <p className="mt-1 break-words font-mono text-lg font-semibold text-[#0C2D58] tabular-nums sm:text-xl">{kpi.value}</p>
                  </div>
                ))}
              </div>

              {programs.length === 0 && hasPerm('settings.manage') && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D4AF37]/50 bg-[#FCFBF5] p-6">
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-[#0C2D58]">Initialize Six-Division Starter Programs</h2>
                    <p className="mt-1 text-xs text-[#0C2D58]/75">
                      No operational programs are in the database yet. You may initialize starter programs, worship schedules, courses, events, and stewardship campaigns across all 6 divisions.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSeedStarterPrograms}
                    className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
                  >
                    Initialize Starter Programs
                  </button>
                </div>
              )}

              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Configured Environment Integrations</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
                  <div className="rounded-lg border border-[#0C2D58]/10 p-3">
                    <p className="font-semibold text-[#0C2D58]">Database Engine</p>
                    <p className="mt-1 text-[#0C2D58]/80">{dashboard?.integrations?.database?.note}</p>
                  </div>
                  <div className="rounded-lg border border-[#0C2D58]/10 p-3">
                    <p className="font-semibold text-[#0C2D58]">AI Providers</p>
                    <p className="mt-1 text-[#0C2D58]/80">
                      Active: {dashboard?.integrations?.ai?.activeProvider} ({dashboard?.integrations?.ai?.activeModel}) · Gemini:{' '}
                      {dashboard?.integrations?.ai?.geminiConfigured ? 'Configured' : 'Not Configured'} · OpenAI:{' '}
                      {dashboard?.integrations?.ai?.openaiConfigured ? 'Configured' : 'Not Configured'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#0C2D58]/10 p-3">
                    <p className="font-semibold text-[#0C2D58]">Email Provider</p>
                    <p className="mt-1 text-[#0C2D58]/80">{dashboard?.integrations?.email?.status}</p>
                  </div>
                  <div className="rounded-lg border border-[#0C2D58]/10 p-3">
                    <p className="font-semibold text-[#0C2D58]">Payment Gateway</p>
                    <p className="mt-1 text-[#0C2D58]/80">{dashboard?.integrations?.payments?.status}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SDG PROGRAM CATALOG (54 TEMPLATES + HUMAN APPROVAL GATE) */}
          {tab === 'sdg-catalog' && (
            <AdminSdgWorkspace
              programs={programs}
              hasPerm={hasPerm}
              onRefresh={() => loadAllForTab('sdg-catalog')}
              onAlert={setAlert}
              onOpenProjectBoard={(programId) => {
                setBoardProgramId(programId);
                setTab('projects');
              }}
            />
          )}

          {/* PROJECT KANBAN, TIMELINE, BUDGET & BENEFICIARIES */}
          {tab === 'projects' && (
            <AdminProjectBoard
              programs={programs}
              initialProgramId={boardProgramId}
              hasPerm={hasPerm}
              onAlert={setAlert}
            />
          )}

          {/* SIX DIVISIONS & PROGRAMS */}
          {tab === 'divisions' && (
            <div className="space-y-6">
              {hasPerm('programs.create') && (
                <form onSubmit={handleCreateProgram} className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
                  <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Create Program (All 6 Divisions)</h2>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      placeholder="Program Title"
                      value={progForm.title}
                      onChange={(e) => setProgForm({ ...progForm, title: e.target.value })}
                      className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm sm:col-span-2"
                    />
                    <select
                      value={progForm.divisionId}
                      onChange={(e) => setProgForm({ ...progForm, divisionId: Number(e.target.value) })}
                      className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                    >
                      {PROGRAM_DIVISIONS.map((d) => (
                        <option key={d.id} value={d.id}>{d.code}: {d.shortName}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      placeholder="Target Beneficiaries"
                      value={progForm.targetBeneficiaries}
                      onChange={(e) => setProgForm({ ...progForm, targetBeneficiaries: e.target.value })}
                      className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Budget (PHP)"
                      value={progForm.budgetPhp}
                      onChange={(e) => setProgForm({ ...progForm, budgetPhp: e.target.value })}
                      className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                    <input
                      type="text"
                      placeholder="Funding Source"
                      value={progForm.fundingSource}
                      onChange={(e) => setProgForm({ ...progForm, fundingSource: e.target.value })}
                      className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Objectives"
                    value={progForm.objectives}
                    onChange={(e) => setProgForm({ ...progForm, objectives: e.target.value })}
                    className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    rows={2}
                    placeholder="Program Description"
                    value={progForm.description}
                    onChange={(e) => setProgForm({ ...progForm, description: e.target.value })}
                    className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                  />
                  <button type="submit" className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">
                    Submit Program for Approval
                  </button>
                </form>
              )}

              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Program Lifecycle Management</h2>
                <div className="mt-4 divide-y divide-[#0C2D58]/10">
                  {programs.length === 0 ? (
                    <p className="py-4 text-sm text-[#0C2D58]/70">No programs created yet.</p>
                  ) : (
                    programs.map((p) => (
                      <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 py-3 text-sm">
                        <div>
                          <p className="text-xs text-[#0C2D58]/60">
                            {p.program_code} · {p.division_name} · Status: <strong>{p.status}</strong>
                          </p>
                          <p className="font-medium text-[#0C2D58]">{p.title}</p>
                        </div>
                        {hasPerm('programs.approve') && (
                          <div className="flex gap-1.5">
                            {['Approved', 'Active', 'On Hold', 'Completed'].map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={async () => {
                                  await apiFetch(`/api/programs/${p.id}/status`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({ status: st }),
                                  });
                                  loadAllForTab('divisions');
                                }}
                                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                                  p.status === st
                                    ? 'bg-[#0B6B2B] text-white'
                                    : 'border border-[#0C2D58]/20 text-[#0C2D58] hover:bg-[#F9F5E6]'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Division 3: Courses & Certificate Issuance */}
              {hasPerm('education.manage') && (
                <div className="grid gap-6 md:grid-cols-2">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await apiFetch('/api/courses', { method: 'POST', body: JSON.stringify(courseForm) });
                      setCourseForm({ title: '', category: 'Christian Education', instructorName: '', schedule: '', description: '' });
                      setAlert({ type: 'success', text: 'Course published.' });
                      loadAllForTab('divisions');
                    }}
                    className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-3"
                  >
                    <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Division 3: Create Course</h3>
                    <input type="text" required placeholder="Course Title" value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                    <input type="text" required placeholder="Instructor Name" value={courseForm.instructorName} onChange={(e) => setCourseForm({ ...courseForm, instructorName: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                    <input type="text" required placeholder="Schedule (e.g., Saturdays 10AM)" value={courseForm.schedule} onChange={(e) => setCourseForm({ ...courseForm, schedule: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                    <textarea required rows={2} placeholder="Course Description" value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                    <button type="submit" className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">Create Course ({coursesList.length} total)</button>
                  </form>

                  {hasPerm('education.certificates.issue') && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const res = await apiFetch<{ certificateCode: string }>('/api/certificates', { method: 'POST', body: JSON.stringify(certForm) });
                        setCertForm({ recipientName: '', recipientEmail: '', title: '' });
                        setAlert({ type: 'success', text: `Official certificate issued: ${res.certificateCode}` });
                      }}
                      className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-3"
                    >
                      <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Issue Official Training Certificate</h3>
                      <input type="text" required placeholder="Recipient Full Name" value={certForm.recipientName} onChange={(e) => setCertForm({ ...certForm, recipientName: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                      <input type="email" required placeholder="Recipient Email" value={certForm.recipientEmail} onChange={(e) => setCertForm({ ...certForm, recipientEmail: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                      <input type="text" required placeholder="Certificate Title" value={certForm.title} onChange={(e) => setCertForm({ ...certForm, title: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                      <button type="submit" className="rounded-lg bg-[#0C2D58] px-4 py-2 text-xs font-semibold text-white">Issue Authorized Certificate</button>
                    </form>
                  )}
                </div>
              )}

              {/* Division 5: Media & Announcements Human Approval Queue */}
              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
                <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Division 5: Announcements & Human Publication Gate</h3>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch('/api/announcements', { method: 'POST', body: JSON.stringify(annForm) });
                    setAnnForm({ title: '', body: '', divisionId: 5 });
                    setAlert({ type: 'success', text: 'Announcement drafted (Pending Human Approval).' });
                    loadAllForTab('divisions');
                  }}
                  className="grid gap-3 sm:grid-cols-3"
                >
                  <input type="text" required placeholder="Announcement Headline" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm sm:col-span-2" />
                  <button type="submit" className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">Draft Announcement</button>
                  <textarea required rows={2} placeholder="Announcement text..." value={annForm.body} onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm sm:col-span-3" />
                </form>

                <div className="divide-y divide-[#0C2D58]/10">
                  {mediaManage.announcements.map((a) => (
                    <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-[#0C2D58]">{a.title}</p>
                        <p className="text-xs text-[#0C2D58]/60">Status: {a.status}</p>
                      </div>
                      {hasPerm('media.publish.approve') && a.status === 'Pending Approval' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/announcements/${a.id}/approve`, { method: 'POST', body: JSON.stringify({ decision: 'Published' }) });
                              loadAllForTab('divisions');
                            }}
                            className="rounded-md bg-[#0B6B2B] px-3 py-1 text-xs font-semibold text-white"
                          >
                            Approve & Publish
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/announcements/${a.id}/approve`, { method: 'POST', body: JSON.stringify({ decision: 'Rejected' }) });
                              loadAllForTab('divisions');
                            }}
                            className="rounded-md border border-red-300 px-3 py-1 text-xs font-semibold text-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Division 1 & 2/4 Restricted Pastoral & Assistance Queues */}
              {hasPerm('ministries.pastoral.view') && (
                <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                  <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Division 1: Confidential Prayer & Pastoral Care ({pastoralRecords.length})</h3>
                  <div className="mt-3 divide-y divide-[#0C2D58]/10">
                    {pastoralRecords.map((pr) => (
                      <div key={pr.id} className="py-3 text-sm">
                        <p className="text-xs text-[#0B6B2B]">{pr.requester_name} · {pr.request_category} · {pr.status}</p>
                        <p className="mt-1 text-[#0C2D58]">{pr.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {hasPerm('outreach.beneficiaries.manage') && (
                <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                  <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Divisions 2 & 4: Community Assistance & Care Requests ({assistanceData.assistanceRequests.length})</h3>
                  <div className="mt-3 divide-y divide-[#0C2D58]/10">
                    {assistanceData.assistanceRequests.map((ar) => (
                      <div key={ar.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                        <div>
                          <p className="text-xs text-[#0C2D58]/60">{ar.requester_name} ({ar.requester_email}) · {ar.request_type} · {ar.status}</p>
                          <p className="mt-1 text-[#0C2D58]">{ar.details}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/assistance-requests/${ar.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'In Review' }) });
                            loadAllForTab('divisions');
                          }}
                          className="rounded-md border border-[#0B6B2B] px-3 py-1 text-xs font-semibold text-[#0B6B2B]"
                        >
                          Mark In Review
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* EVENTS & VOLUNTEERS */}
          {tab === 'events' && (
            <div className="space-y-6">
              {hasPerm('events.manage') && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch('/api/events', { method: 'POST', body: JSON.stringify(eventForm) });
                    setEventForm({ title: '', divisionId: 1, eventDate: '', startTime: '09:00', location: '', description: '', capacity: '100' });
                    setAlert({ type: 'success', text: 'Event scheduled.' });
                    loadAllForTab('events');
                  }}
                  className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-3"
                >
                  <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Schedule New Event</h2>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input type="text" required placeholder="Event Title" value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm sm:col-span-2" />
                    <select value={eventForm.divisionId} onChange={(e) => setEventForm({ ...eventForm, divisionId: Number(e.target.value) })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm">
                      {PROGRAM_DIVISIONS.map((d) => <option key={d.id} value={d.id}>{d.shortName}</option>)}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <input type="date" required value={eventForm.eventDate} onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                    <input type="time" required value={eventForm.startTime} onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                    <input type="text" required placeholder="Location" value={eventForm.location} onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                    <input type="number" required placeholder="Capacity" value={eventForm.capacity} onChange={(e) => setEventForm({ ...eventForm, capacity: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm font-mono tabular-nums" />
                  </div>
                  <textarea required rows={2} placeholder="Event Description" value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                  <button type="submit" className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">Publish Event ({events.length} total)</button>
                </form>
              )}

              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Volunteer Directory & Hour Verification</h2>
                <div className="mt-4 divide-y divide-[#0C2D58]/10">
                  {volunteersData.volunteers.length === 0 ? (
                    <p className="py-3 text-sm text-[#0C2D58]/70">No registered volunteers yet.</p>
                  ) : (
                    volunteersData.volunteers.map((v: any) => (
                      <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                        <div>
                          <p className="font-medium text-[#0C2D58]">{v.full_name} · {v.email}</p>
                          <p className="text-xs text-[#0C2D58]/65">Skills: {v.skills} · Availability: {v.availability}</p>
                        </div>
                        <span className="font-mono text-xs text-[#0B6B2B] tabular-nums">{v.logged_hours} hrs logged</span>
                      </div>
                    ))
                  )}
                </div>

                {volunteersData.hours.filter((h: any) => !h.verified_at).length > 0 && (
                  <div className="mt-6 border-t border-[#0C2D58]/10 pt-4">
                    <h3 className="text-sm font-semibold text-[#0C2D58]">Pending Volunteer Hours Verification</h3>
                    <div className="mt-2 space-y-2">
                      {volunteersData.hours
                        .filter((h: any) => !h.verified_at)
                        .map((h: any) => (
                          <div key={h.id} className="flex items-center justify-between rounded-lg border border-[#0C2D58]/10 p-3 text-xs">
                            <span>{h.volunteer_name} · {h.activity_date} · <strong className="font-mono">{h.hours} hrs</strong> ({h.notes})</span>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/volunteers/hours/${h.id}/verify`, { method: 'POST' });
                                loadAllForTab('events');
                              }}
                              className="rounded-md bg-[#0B6B2B] px-3 py-1 font-semibold text-white"
                            >
                              Verify Hours
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* DONATIONS & FINANCE */}
          {tab === 'finance' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-4">
                  <p className="text-xs text-[#0C2D58]/70">Verified Donations</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#0B6B2B] tabular-nums">₱{Number(financeData.totals.verifiedDonationsPhp || 0).toLocaleString()}</p>
                </div>
                <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-4">
                  <p className="text-xs text-[#0C2D58]/70">Pending Verification</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#B08D22] tabular-nums">₱{Number(financeData.totals.pendingDonationsPhp || 0).toLocaleString()}</p>
                </div>
                <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-4">
                  <p className="text-xs text-[#0C2D58]/70">Restricted Funds</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#0C2D58] tabular-nums">₱{Number(financeData.totals.restrictedDonationsPhp || 0).toLocaleString()}</p>
                </div>
                <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-4">
                  <p className="text-xs text-[#0C2D58]/70">Approved Allocations</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#0C2D58] tabular-nums">₱{Number(financeData.totals.approvedAllocationsPhp || 0).toLocaleString()}</p>
                </div>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/api/campaigns', { method: 'POST', body: JSON.stringify({ ...campForm, goalAmountPhp: Number(campForm.goalAmountPhp) }) });
                  setCampForm({ title: '', divisionId: 1, category: 'General Fund', goalAmountPhp: '100000', isRestricted: false, description: '' });
                  setAlert({ type: 'success', text: 'Donation campaign created.' });
                  loadAllForTab('finance');
                }}
                className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-3"
              >
                <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Create Stewardship Campaign</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input type="text" required placeholder="Campaign Title" value={campForm.title} onChange={(e) => setCampForm({ ...campForm, title: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm sm:col-span-2" />
                  <input type="number" required placeholder="Goal (PHP)" value={campForm.goalAmountPhp} onChange={(e) => setCampForm({ ...campForm, goalAmountPhp: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm font-mono tabular-nums" />
                </div>
                <input type="text" required placeholder="Campaign Description" value={campForm.description} onChange={(e) => setCampForm({ ...campForm, description: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm" />
                <label className="flex items-center gap-2 text-xs text-[#0C2D58]/80">
                  <input type="checkbox" checked={campForm.isRestricted} onChange={(e) => setCampForm({ ...campForm, isRestricted: e.target.checked })} />
                  <span>Restricted Fund Campaign</span>
                </label>
                <button type="submit" className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">Create Campaign</button>
              </form>

              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Donation Verification Ledger (Separation of Duties)</h2>
                <div className="mt-4 divide-y divide-[#0C2D58]/10">
                  {financeData.donations.length === 0 ? (
                    <p className="py-4 text-sm text-[#0C2D58]/70">No donation references recorded yet.</p>
                  ) : (
                    financeData.donations.map((d: any) => (
                      <div key={d.id} className="flex flex-wrap items-center justify-between gap-4 py-3 text-sm">
                        <div>
                          <p className="font-medium text-[#0C2D58]">
                            {d.donor_name} · <span className="font-mono text-[#0B6B2B] tabular-nums">₱{Number(d.amount_php).toLocaleString()}</span>
                          </p>
                          <p className="text-xs text-[#0C2D58]/65">
                            Ref: {d.reference_code} · {d.payment_method} · Status: <strong>{d.status}</strong> {d.receipt_number ? `· ${d.receipt_number}` : ''}
                          </p>
                        </div>
                        {hasPerm('finance.verify') && d.status === 'Pending Verification' && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await apiFetch(`/api/donations/${d.id}/verify`, { method: 'POST', body: JSON.stringify({ decision: 'Verified' }) });
                                  loadAllForTab('finance');
                                } catch (err: any) {
                                  setAlert({ type: 'error', text: err.message });
                                }
                              }}
                              className="rounded-md bg-[#0B6B2B] px-3 py-1 text-xs font-semibold text-white"
                            >
                              Verify & Issue Receipt
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/donations/${d.id}/verify`, { method: 'POST', body: JSON.stringify({ decision: 'Rejected' }) });
                                loadAllForTab('finance');
                              }}
                              className="rounded-md border border-red-300 px-3 py-1 text-xs font-semibold text-red-700"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* FUNDING & GRANT STUDIO */}
          {tab === 'funding' && (
            <AdminFundingGrantStudio
              programs={programs}
              fundingData={fundingData}
              aiProviderStatus={aiData.providerStatus || dashboard?.integrations?.ai}
              hasPerm={hasPerm}
              onRefresh={() => loadAllForTab('funding')}
              onAlert={setAlert}
            />
          )}

          {/* 17-SDG IMPACT & VERIFICATION DASHBOARD */}
          {tab === 'sdg-impact' && (
            <AdminImpactDashboard hasPerm={hasPerm} onAlert={setAlert} />
          )}

          {/* AI INNOVATION NETWORK (6 MODULES + 18 AGENTS + ORCHESTRATOR + HUMAN APPROVAL) */}
          {tab === 'ai' && (
            <div className="space-y-6">
              {/* Six AI Innovation Modules Overview */}
              <div className="rounded-xl border border-[#D4AF37]/40 bg-[#FCFBF5] p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6B2B]">{ORG_INFO.aiInitiativeName}</p>
                    <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Six AI Innovation Modules &amp; Human Oversight</h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6B2B]">
                    <ShieldCheck className="h-4 w-4" />
                    Part 9.2 Human Gates Active
                  </span>
                </div>
                <p className="text-xs text-[#0C2D58]/80">
                  AI agents remain strictly advisory and read-only on verified aggregates. Public posts, partner MOAs, grant submissions, disbursements, and RA 10173 records require authorized human approval.
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {AI_INNOVATION_MODULES.map((mod) => (
                    <div key={mod.id} className="rounded-lg border border-[#0C2D58]/10 bg-white p-3 text-xs">
                      <p className="font-semibold text-[#0C2D58]">{mod.name}</p>
                      <p className="mt-1 text-[#0C2D58]/75">{mod.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">
                      {ORG_INFO.aiInitiativeName} Orchestrator (18 Specialized Agents)
                    </h2>
                    <p className="text-xs text-[#0C2D58]/70">
                      Provider: {aiData.providerStatus?.activeProvider || 'gemini'} · Model: {aiData.providerStatus?.activeModel || 'gemini-4-hydrogen'} ·{' '}
                      {aiData.providerStatus?.anyProviderConfigured ? 'Configured Server-Side' : 'API Key Not Configured'}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#0B6B2B] tabular-nums">
                    Executions: {aiData.usageSummary?.totalExecutions || 0} · Est. Tokens: {aiData.usageSummary?.totalTokens || 0}
                  </span>
                </div>

                <form onSubmit={handleInvokeAI} className="space-y-3 border-t border-[#0C2D58]/10 pt-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <select
                      value={selectedAgent}
                      onChange={(e) => setSelectedAgent(e.target.value)}
                      className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm sm:col-span-2"
                    >
                      {aiData.agents.map((ag) => (
                        <option key={ag.agent_code} value={ag.agent_code}>
                          {ag.agent_code}: {ag.name} ({ag.assistant_group})
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={aiLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E] disabled:opacity-60"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {aiLoading ? 'Orchestrating...' : 'Invoke Agent'}
                    </button>
                  </div>
                  <textarea
                    required
                    rows={3}
                    placeholder="Enter an authorized operational request (e.g., Draft a structured volunteer orientation plan for Division 2 based on current active programs)..."
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                  />
                </form>

                {aiLatestOutput && (
                  <div className="rounded-lg border border-[#0B6B2B]/30 bg-[#FCFBF5] p-4 space-y-2">
                    <p className="text-xs font-semibold text-[#0B6B2B]">
                      {aiLatestOutput.agentCode} · {aiLatestOutput.agentName} · Status: {aiLatestOutput.approvalStatus}
                    </p>
                    <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#0C2D58]">
                      {aiLatestOutput.responseText}
                    </div>
                  </div>
                )}
              </div>

              {/* Human Approval Queue */}
              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Human Approval Queue & Execution Audit</h3>
                <div className="mt-4 divide-y divide-[#0C2D58]/10">
                  {aiData.executions.length === 0 ? (
                    <p className="py-4 text-sm text-[#0C2D58]/70">No AI executions recorded yet.</p>
                  ) : (
                    aiData.executions.map((ex) => (
                      <div key={ex.id} className="space-y-2 py-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0C2D58]">
                            #{ex.id} · {ex.agent_code} ({ex.agent_name}) · By {ex.requester_name} · {ex.provider}/{ex.model_name}
                          </span>
                          <span className="text-xs font-medium text-[#0B6B2B]">{ex.approval_status}</span>
                        </div>
                        <p className="text-xs text-[#0C2D58]/75">Prompt: {ex.prompt_summary}</p>
                        {ex.response_text && (
                          <p className="rounded-md bg-[#F9F5E6] p-2.5 text-xs whitespace-pre-wrap text-[#0C2D58]/90">
                            {ex.response_text.slice(0, 450)}{ex.response_text.length > 450 ? '...' : ''}
                          </p>
                        )}
                        {hasPerm('ai.approvals.decide') && ex.approval_status === 'Pending Human Approval' && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/ai/executions/${ex.id}/decide`, { method: 'POST', body: JSON.stringify({ decision: 'Approved' }) });
                                loadAllForTab('ai');
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-[#0B6B2B] px-3 py-1 text-xs font-semibold text-white"
                            >
                              <Check className="h-3 w-3" /> Approve Proposal
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/ai/executions/${ex.id}/decide`, { method: 'POST', body: JSON.stringify({ decision: 'Rejected' }) });
                                loadAllForTab('ai');
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-red-300 px-3 py-1 text-xs font-semibold text-red-700"
                            >
                              <X className="h-3 w-3" /> Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* 18-Agent Directory */}
              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">18-Agent Workforce Governance &amp; Deployment Matrix</h3>
                    <p className="text-xs text-[#0C2D58]/70">
                      Each agent enforces human supervision, security classification, testing status, and deployment controls.
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {aiData.agents.map((ag) => {
                    const spec = AI_AGENTS_CATALOG.find((c) => c.agentCode === ag.agent_code);
                    const tasks: string[] = Array.isArray(ag.assignedTasks) ? ag.assignedTasks : [];
                    return (
                      <div key={ag.agent_code} className="rounded-lg border border-[#0C2D58]/10 p-3.5 text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[#0B6B2B]">{ag.agent_code} · {ag.name}</p>
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0B6B2B]" />
                        </div>
                        <p className="text-[11px] font-medium text-[#B08D22]">
                          {ag.assistant_group} · Supervisor: {ag.human_supervisor || 'Program Director'}
                        </p>
                        <p className="text-[#0C2D58]/80">{ag.description}</p>
                        {spec?.operationalBoundaries && (
                          <p className="text-[11px] text-[#0C2D58]/70">
                            <strong>Boundary:</strong> {spec.operationalBoundaries}
                          </p>
                        )}
                        {tasks.length > 0 && (
                          <p className="text-[11px] text-[#0C2D58]/70">
                            <strong>Assigned Tasks:</strong> {tasks.join('; ')}
                          </p>
                        )}
                        <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-[#0C2D58]/75">
                          <div>
                            <strong>Security:</strong> {ag.security_classification || 'Internal Restricted'}
                          </div>
                          <div className="font-mono tabular-nums">
                            <strong>Limit:</strong> {ag.daily_limit}/day
                          </div>
                        </div>
                        {hasPerm('ai.approvals.decide') ? (
                          <div className="grid grid-cols-2 gap-2 pt-1.5">
                            <select
                              aria-label={`${ag.agent_code} testing status`}
                              value={ag.testing_status || 'Sandbox Verified'}
                              onChange={async (e) => {
                                await apiFetch(`/api/ai/agents/${ag.agent_code}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ testingStatus: e.target.value }),
                                });
                                setAlert({ type: 'success', text: `Updated testing status for ${ag.agent_code}.` });
                                loadAllForTab('ai');
                              }}
                              className="rounded border border-[#0C2D58]/20 bg-white px-2 py-1 text-[11px]"
                            >
                              <option value="Sandbox Verified">Testing: Sandbox Verified</option>
                              <option value="QA Review">Testing: QA Review</option>
                              <option value="UAT Passed">Testing: UAT Passed</option>
                            </select>
                            <select
                              aria-label={`${ag.agent_code} deployment status`}
                              value={ag.deployment_status || 'Advisory Only'}
                              onChange={async (e) => {
                                await apiFetch(`/api/ai/agents/${ag.agent_code}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ deploymentStatus: e.target.value }),
                                });
                                setAlert({ type: 'success', text: `Updated deployment status for ${ag.agent_code}.` });
                                loadAllForTab('ai');
                              }}
                              className="rounded border border-[#0C2D58]/20 bg-white px-2 py-1 text-[11px]"
                            >
                              <option value="Advisory Only">Deploy: Advisory Only</option>
                              <option value="Active Supervised">Deploy: Active Supervised</option>
                              <option value="Paused">Deploy: Paused</option>
                            </select>
                          </div>
                        ) : (
                          <p className="text-[11px] text-[#0C2D58]/65">
                            Testing: {ag.testing_status || 'Sandbox Verified'} · Deployment: {ag.deployment_status || 'Advisory Only'}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PRIVATE DOCUMENT VAULT */}
          {tab === 'vault' && (
            <div className="space-y-6">
              {hasPerm('documents.manage') && (
                <form onSubmit={handleUploadVaultDoc} className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-3">
                  <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Upload to Private Document Vault</h2>
                  <p className="text-xs text-[#0C2D58]/70">
                    Supports PDF, DOCX, XLSX, PNG, JPG, TXT (max 10 MB). Private by default; downloads use 5-minute HMAC-signed temporary URLs.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input type="text" required placeholder="Document Title" value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm sm:col-span-2" />
                    <select value={docForm.category} onChange={(e) => setDocForm({ ...docForm, category: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm">
                      <option value="Program Report">Program Report</option>
                      <option value="Partnership MOA">Partnership MOA</option>
                      <option value="Funding Proposal">Funding Proposal</option>
                      <option value="Educational Material">Educational Material</option>
                      <option value="Governance Record">Governance Record</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <input type="file" required onChange={handleFileSelect} className="text-xs text-[#0C2D58]" />
                    <label className="flex items-center gap-2 text-xs text-[#0C2D58]/80">
                      <input type="checkbox" checked={docForm.isPublic} onChange={(e) => setDocForm({ ...docForm, isPublic: e.target.checked })} />
                      <span>Publish to Public Community Resources</span>
                    </label>
                  </div>
                  <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Securely
                  </button>
                </form>
              )}

              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Vault Inventory ({vaultDocs.length})</h2>
                <div className="mt-4 divide-y divide-[#0C2D58]/10">
                  {vaultDocs.map((doc) => (
                    <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-medium text-[#0C2D58]">{doc.title} (v{doc.version})</p>
                        <p className="text-xs text-[#0C2D58]/60">
                          {doc.category} · {doc.is_public ? 'Public Approved' : 'Private Vault'} · SHA256: {doc.checksum_sha256.slice(0, 12)}...
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSignedDownload(doc.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#0B6B2B] px-3 py-1 text-xs font-semibold text-[#0B6B2B]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Signed Download
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* RBAC, AUDIT & RA 10173 GOVERNANCE */}
          {tab === 'governance' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setAlert(null);
                  try {
                    await apiFetch('/api/admin/organization', {
                      method: 'PUT',
                      body: JSON.stringify(orgForm),
                    });
                    setAlert({ type: 'success', text: 'Official organization contact settings updated in database.' });
                  } catch (err: any) {
                    setAlert({ type: 'error', text: err.message });
                  }
                }}
                className="rounded-xl border border-[#D4AF37]/40 bg-white p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0C2D58]/10 pb-3">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">
                      Official Organization Identity &amp; Contact Settings
                    </h2>
                    <p className="text-xs text-[#0C2D58]/75">
                      {ORG_INFO.legalName} · DBA: {ORG_INFO.operatingName} · Reg. No. {ORG_INFO.regNumber}
                    </p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-[#0C2D58]">Official Contact Person</label>
                    <input
                      type="text"
                      required
                      disabled={!hasPerm('settings.manage')}
                      value={orgForm.contactPerson}
                      onChange={(e) => setOrgForm({ ...orgForm, contactPerson: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#0C2D58]">Office Address</label>
                    <input
                      type="text"
                      required
                      disabled={!hasPerm('settings.manage')}
                      value={orgForm.officeAddress}
                      onChange={(e) => setOrgForm({ ...orgForm, officeAddress: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0C2D58]">Mobile Phone</label>
                    <input
                      type="text"
                      required
                      disabled={!hasPerm('settings.manage')}
                      value={orgForm.mobilePhone}
                      onChange={(e) => setOrgForm({ ...orgForm, mobilePhone: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0C2D58]">WhatsApp Number</label>
                    <input
                      type="text"
                      required
                      disabled={!hasPerm('settings.manage')}
                      value={orgForm.whatsappNumber}
                      onChange={(e) => setOrgForm({ ...orgForm, whatsappNumber: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0C2D58]">Official Email Address</label>
                    <input
                      type="email"
                      required
                      disabled={!hasPerm('settings.manage')}
                      value={orgForm.contactEmail}
                      onChange={(e) => setOrgForm({ ...orgForm, contactEmail: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                {hasPerm('settings.manage') && (
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
                  >
                    Save Organization Contact Settings
                  </button>
                )}
              </form>

              {hasPerm('users.manage') && (
                <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                  <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">User & 18-Role Access Control</h2>
                  <div className="mt-4 divide-y divide-[#0C2D58]/10">
                    {usersData.users.map((u) => (
                      <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                        <div>
                          <p className="font-medium text-[#0C2D58]">{u.full_name} ({u.email})</p>
                          <p className="text-xs text-[#0C2D58]/65">
                            Roles: {u.roles.map((r: any) => r.name).join(', ')}
                          </p>
                        </div>
                        <select
                          defaultValue=""
                          onChange={async (e) => {
                            if (!e.target.value) return;
                            await apiFetch(`/api/admin/users/${u.id}/roles`, {
                              method: 'PUT',
                              body: JSON.stringify({ roleSlugs: [e.target.value] }),
                            });
                            setAlert({ type: 'success', text: `Updated primary role for ${u.email}.` });
                            loadAllForTab('governance');
                          }}
                          className="rounded-lg border border-[#0C2D58]/20 px-2.5 py-1.5 text-xs"
                        >
                          <option value="">Assign Role...</option>
                          {usersData.roles.map((r) => (
                            <option key={r.slug} value={r.slug}>{r.name}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {hasPerm('audit.view') && (
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                    <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">RA 10173 Compliance Checklist</h3>
                    <div className="mt-3 space-y-2">
                      {auditData.checklist.map((item: any) => (
                        <div key={item.code} className="border-t border-[#0C2D58]/10 pt-2 text-xs">
                          <p className="font-semibold text-[#0C2D58]">{item.code} · {item.title}</p>
                          <p className="text-[#0C2D58]/65">{item.law_reference} · Status: {item.status}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-3">
                    <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Security Incident & DSR Register</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await apiFetch('/api/admin/incidents', { method: 'POST', body: JSON.stringify(incidentForm) });
                        setIncidentForm({ title: '', severity: 'Low', description: '' });
                        loadAllForTab('governance');
                      }}
                      className="space-y-2"
                    >
                      <input type="text" required placeholder="Incident Title" value={incidentForm.title} onChange={(e) => setIncidentForm({ ...incidentForm, title: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-1.5 text-xs" />
                      <input type="text" required placeholder="Incident Details" value={incidentForm.description} onChange={(e) => setIncidentForm({ ...incidentForm, description: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-1.5 text-xs" />
                      <button type="submit" className="rounded-md bg-[#0C2D58] px-3 py-1.5 text-xs font-semibold text-white">Log Incident</button>
                    </form>
                    <p className="text-xs text-[#0C2D58]/70">
                      DSR Requests: {auditData.dataSubjectRequests.length} · Incidents: {auditData.incidents.length}
                    </p>
                  </div>
                </div>
              )}

              {hasPerm('audit.view') && (
                <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                  <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Immutable Audit Trail (Latest 150)</h3>
                  <div className="mt-3 max-h-80 overflow-y-auto divide-y divide-[#0C2D58]/10 text-xs">
                    {auditData.logs.map((log: any) => (
                      <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span className="font-mono text-[#0C2D58]">
                          {log.created_at} · <strong>{log.action}</strong> ({log.target_type})
                        </span>
                        <span className="text-[#0C2D58]/70">{log.actor_email || 'System/Guest'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 12-PHASE ROADMAP & VERIFIED REPORTS */}
          {tab === 'roadmap' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Verified Impact & Program Exports</h2>
                  <p className="text-xs text-[#0C2D58]/70">Export verified database program data to CSV, Excel, or Print PDF.</p>
                </div>
                {hasPerm('reports.export') && (
                  <div className="flex gap-2">
                    <a href="/api/reports/export?format=csv" className="rounded-lg border border-[#0B6B2B] px-3 py-2 text-xs font-semibold text-[#0B6B2B]">Export CSV</a>
                    <a href="/api/reports/export?format=excel" className="rounded-lg border border-[#0C2D58] px-3 py-2 text-xs font-semibold text-[#0C2D58]">Export Excel</a>
                    <button type="button" onClick={() => window.print()} className="rounded-lg bg-[#0B6B2B] px-3 py-2 text-xs font-semibold text-white">Print PDF</button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6">
                <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">Release Gates (1–7)</h2>
                <div className="mt-4 divide-y divide-[#0C2D58]/10">
                  {roadmapData.releaseGates.map((g) => (
                    <div key={g.gate_number} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-medium text-[#0C2D58]">Gate {g.gate_number}: {g.title}</p>
                        <p className="text-xs text-[#0C2D58]/65">{g.notes}</p>
                      </div>
                      <span className="text-xs font-semibold text-[#0B6B2B]">{g.status}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#0C2D58]">
                    12-Phase Development Roadmap (Illustrative 16-Week Framework)
                  </h2>
                  <p className="mt-1 text-xs text-[#0C2D58]/75">
                    Illustrative 16-week planning baseline only; phase status updates require authorized administrator sign-off and do not represent completed milestones unless explicitly verified.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {roadmapData.phases.map((p) => (
                    <div key={p.phase_number} className="rounded-lg border border-[#0C2D58]/10 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0B6B2B]">
                          Phase {String(p.phase_number).padStart(2, '0')} · {p.week_range}
                        </span>
                        {hasPerm('settings.manage') ? (
                          <select
                            aria-label={`Phase ${p.phase_number} status`}
                            value={p.status}
                            onChange={async (e) => {
                              try {
                                await apiFetch(`/api/admin/roadmap/${p.phase_number}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: e.target.value }),
                                });
                                setAlert({ type: 'success', text: `Phase ${p.phase_number} status updated to ${e.target.value}.` });
                                loadAllForTab('roadmap');
                              } catch (err: any) {
                                setAlert({ type: 'error', text: err.message });
                              }
                            }}
                            className="rounded-md border border-[#0C2D58]/20 bg-white px-2 py-1 text-[11px] font-medium text-[#0C2D58]"
                          >
                            <option value="Planned">Planned</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="On Hold">On Hold</option>
                          </select>
                        ) : (
                          <span className="font-medium text-[#0C2D58]">{p.status}</span>
                        )}
                      </div>
                      <p className="mt-1 font-semibold text-[#0C2D58]">{p.title}</p>
                      <p className="mt-1 text-[#0C2D58]/75">Owner: {p.responsible_role}</p>
                      <p className="mt-1 text-[#0C2D58]/65">Criteria: {p.acceptance_criteria}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
