import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, ChevronLeft, ChevronRight, Trash2, Users } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface AdminProjectBoardProps {
  programs: any[];
  initialProgramId?: number | null;
  hasPerm: (key: string) => boolean;
  onAlert: (alert: { type: 'success' | 'error'; text: string } | null) => void;
}

const BOARD_COLUMNS = ['Backlog', 'In Progress', 'Review', 'Done'] as const;
type BoardSubTab = 'kanban' | 'timeline' | 'budget' | 'indicators';

export function AdminProjectBoard({
  programs,
  initialProgramId,
  hasPerm,
  onAlert,
}: AdminProjectBoardProps) {
  const [selectedProgramId, setSelectedProgramId] = useState<number>(
    initialProgramId || programs[0]?.id || 0,
  );
  const [subTab, setSubTab] = useState<BoardSubTab>('kanban');
  const [fullData, setFullData] = useState<any>(null);
  const [beneficiaryData, setBeneficiaryData] = useState<{ beneficiaries: any[]; enrollments: any[] }>({
    beneficiaries: [],
    enrollments: [],
  });

  // Forms
  const [taskForm, setTaskForm] = useState({
    title: '',
    priority: 'Medium',
    assigneeName: '',
    startDate: '',
    dueDate: '',
    boardColumn: 'Backlog',
  });
  const [milestoneForm, setMilestoneForm] = useState({ title: '', dueDate: '', notes: '' });
  const [budgetForm, setBudgetForm] = useState({
    lineItem: '',
    category: 'Program Operations',
    plannedPhp: '25000',
    fundingSource: '',
  });
  const [indForm, setIndForm] = useState({
    indicatorName: '',
    unit: 'beneficiaries',
    plannedTarget: '100',
  });
  const [benForm, setBenForm] = useState({
    fullName: '',
    contactInfo: '',
    householdSize: '4',
    needsCategory: 'Education / Skills',
    consentRecorded: true,
  });
  const [enrollForm, setEnrollForm] = useState({
    beneficiaryId: '',
    serviceDelivered: '',
    attendanceCount: '1',
    trainingCompleted: false,
    feedbackSummary: '',
  });

  useEffect(() => {
    if (initialProgramId) setSelectedProgramId(initialProgramId);
    else if (!selectedProgramId && programs[0]?.id) setSelectedProgramId(programs[0].id);
  }, [initialProgramId, programs]);

  const loadBoardData = async (pid: number) => {
    if (!pid) return;
    try {
      const data = await apiFetch<any>(`/api/programs/${pid}/full`);
      setFullData(data);
    } catch {
      setFullData(null);
    }
    if (hasPerm('outreach.beneficiaries.manage')) {
      apiFetch<any>(`/api/beneficiaries/registry?programId=${pid}`)
        .then(setBeneficiaryData)
        .catch(() => {});
    }
  };

  useEffect(() => {
    if (selectedProgramId) loadBoardData(selectedProgramId);
  }, [selectedProgramId]);

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProgramId) return;
    onAlert(null);
    try {
      await apiFetch(`/api/programs/${selectedProgramId}/tasks`, {
        method: 'POST',
        body: JSON.stringify(taskForm),
      });
      setTaskForm({ title: '', priority: 'Medium', assigneeName: '', startDate: '', dueDate: '', boardColumn: 'Backlog' });
      loadBoardData(selectedProgramId);
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    }
  };

  const moveTask = async (task: any, direction: -1 | 1) => {
    const idx = BOARD_COLUMNS.indexOf(task.board_column);
    const nextIdx = Math.max(0, Math.min(BOARD_COLUMNS.length - 1, idx + direction));
    const nextCol = BOARD_COLUMNS[nextIdx];
    const progressPercent = nextCol === 'Done' ? 100 : nextCol === 'Review' ? 80 : nextCol === 'In Progress' ? 45 : 0;
    await apiFetch(`/api/programs/tasks/${task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ boardColumn: nextCol, progressPercent }),
    });
    loadBoardData(selectedProgramId);
  };

  const budgets = fullData?.budgets || [];
  const totalPlanned = budgets.reduce((s: number, b: any) => s + Number(b.planned_php || 0), 0);
  const totalAllocated = budgets.reduce((s: number, b: any) => s + Number(b.allocated_php || 0), 0);
  const totalUtilized = budgets.reduce((s: number, b: any) => s + Number(b.utilized_php || 0), 0);
  const maxBudget = Math.max(1, totalPlanned, totalAllocated, totalUtilized);

  return (
    <div className="space-y-6">
      {/* Selector & Sub-nav */}
      <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6B2B]">
              Project Delivery, Budgeting, Indicators &amp; RA 10173 Beneficiaries
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0C2D58]">
              Program Implementation &amp; Project Board
            </h2>
          </div>

          <select
            aria-label="Select program to manage"
            value={selectedProgramId}
            onChange={(e) => setSelectedProgramId(Number(e.target.value))}
            className="max-w-md rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-xs font-semibold text-[#0C2D58]"
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.program_code} · {p.title} ({p.status})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[#0C2D58]/10 pt-4">
          {(
            [
              ['kanban', 'Kanban Task Board'],
              ['timeline', 'Timeline / Gantt & Milestones'],
              ['budget', 'Budget & Utilization Chart'],
              ['indicators', 'Indicators & Beneficiaries (RA 10173)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                subTab === id ? 'bg-[#0B6B2B] text-white' : 'border border-[#0C2D58]/15 text-[#0C2D58] hover:bg-[#F9F5E6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* KANBAN BOARD */}
      {subTab === 'kanban' && (
        <div className="space-y-4">
          {hasPerm('programs.create') && (
            <form onSubmit={handleAddTask} className="rounded-xl border border-[#0C2D58]/12 bg-white p-5 space-y-3">
              <h3 className="font-serif text-base font-semibold text-[#0C2D58]">Add Project Task</h3>
              <div className="grid gap-3 sm:grid-cols-5">
                <input
                  type="text"
                  required
                  placeholder="Task title..."
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder="Assignee name"
                  value={taskForm.assigneeName}
                  onChange={(e) => setTaskForm({ ...taskForm, assigneeName: e.target.value })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-xs"
                />
                <input
                  type="date"
                  aria-label="Task due date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-xs"
                />
                <button type="submit" className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">
                  Add Task
                </button>
              </div>
            </form>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {BOARD_COLUMNS.map((col) => {
              const colTasks = (fullData?.tasks || []).filter((t: any) => t.board_column === col);
              return (
                <div key={col} className="rounded-xl border border-[#0C2D58]/12 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-[#0C2D58]/10 pb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#0C2D58]">{col}</h4>
                    <span className="font-mono text-xs text-[#0B6B2B] tabular-nums">{colTasks.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {colTasks.length === 0 ? (
                      <p className="py-4 text-center text-[11px] text-[#0C2D58]/50">No tasks in {col}</p>
                    ) : (
                      colTasks.map((t: any) => (
                        <div key={t.id} className="rounded-lg border border-[#0C2D58]/12 bg-[#FCFBF5] p-3 text-xs space-y-2">
                          <p className="font-semibold text-[#0C2D58]">{t.title}</p>
                          <p className="text-[11px] text-[#0C2D58]/70">
                            {t.assignee_name || 'Unassigned'} · {t.due_date || 'No due date'}
                          </p>
                          {hasPerm('programs.create') && (
                            <div className="flex items-center justify-between pt-1 border-t border-[#0C2D58]/10">
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  disabled={col === 'Backlog'}
                                  onClick={() => moveTask(t, -1)}
                                  aria-label="Move task left"
                                  className="rounded border border-[#0C2D58]/20 p-1 disabled:opacity-35"
                                >
                                  <ChevronLeft className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={col === 'Done'}
                                  onClick={() => moveTask(t, 1)}
                                  aria-label="Move task right"
                                  className="rounded border border-[#0C2D58]/20 p-1 disabled:opacity-35"
                                >
                                  <ChevronRight className="h-3 w-3" />
                                </button>
                              </div>
                              <button
                                type="button"
                                aria-label="Delete task"
                                onClick={async () => {
                                  await apiFetch(`/api/programs/tasks/${t.id}`, { method: 'DELETE' });
                                  loadBoardData(selectedProgramId);
                                }}
                                className="text-red-600 hover:text-red-800"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TIMELINE / GANTT & MILESTONES */}
      {subTab === 'timeline' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
                Execution Timeline / Gantt Progress ({(fullData?.tasks || []).length} tasks)
              </h3>
              <span className="text-xs text-[#0C2D58]/65">
                Target Window: {fullData?.program?.implementation_timeline || '12 Months'}
              </span>
            </div>

            {(fullData?.tasks || []).length === 0 ? (
              <p className="text-xs text-[#0C2D58]/70">
                Add tasks in the Kanban Task Board to visualize schedule progress bars here.
              </p>
            ) : (
              <div className="space-y-3">
                {(fullData?.tasks || []).map((t: any) => {
                  const pct = Number(t.progress_percent || (t.board_column === 'Done' ? 100 : t.board_column === 'Review' ? 75 : t.board_column === 'In Progress' ? 45 : 10));
                  return (
                    <div key={t.id} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-medium text-[#0C2D58]">{t.title} ({t.board_column})</span>
                        <span className="font-mono text-[#0B6B2B] tabular-nums">{t.due_date || 'Schedule TBA'} · {pct}%</span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-md bg-[#F9F5E6] border border-[#0C2D58]/10">
                        <div
                          className="h-full rounded-md bg-[#0B6B2B]"
                          style={{ width: `${Math.max(5, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
            <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Program Milestones</h3>
            {hasPerm('programs.create') && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch(`/api/programs/${selectedProgramId}/milestones`, {
                    method: 'POST',
                    body: JSON.stringify(milestoneForm),
                  });
                  setMilestoneForm({ title: '', dueDate: '', notes: '' });
                  loadBoardData(selectedProgramId);
                }}
                className="grid gap-3 sm:grid-cols-4"
              >
                <input type="text" required placeholder="Milestone title" value={milestoneForm.title} onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-xs sm:col-span-2" />
                <input type="date" value={milestoneForm.dueDate} onChange={(e) => setMilestoneForm({ ...milestoneForm, dueDate: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-xs" />
                <button type="submit" className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">Add Milestone</button>
              </form>
            )}
            <div className="divide-y divide-[#0C2D58]/10 text-xs">
              {(fullData?.milestones || []).map((ms: any) => (
                <div key={ms.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="font-semibold text-[#0C2D58]">{ms.title}</p>
                    <p className="text-[#0C2D58]/65"><Calendar className="mr-1 inline h-3 w-3" />Due: {ms.due_date || 'TBA'} · Status: {ms.status}</p>
                  </div>
                  {hasPerm('programs.create') && ms.status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/programs/milestones/${ms.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: 'Completed' }),
                        });
                        loadBoardData(selectedProgramId);
                      }}
                      className="rounded-md bg-[#0B6B2B] px-3 py-1 text-white font-semibold"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BUDGET & UTILIZATION */}
      {subTab === 'budget' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
            <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
              Budget Allocation &amp; Utilization Comparison (PHP)
            </h3>
            <svg viewBox="0 0 600 130" className="w-full max-w-2xl" role="img" aria-label="Program budget utilization comparison chart">
              {[
                { label: 'Planned Budget', value: totalPlanned, color: '#0C2D58', y: 15 },
                { label: 'Allocated Funds', value: totalAllocated, color: '#B08D22', y: 52 },
                { label: 'Utilized Spend', value: totalUtilized, color: '#0B6B2B', y: 89 },
              ].map((bar) => {
                const w = Math.round((bar.value / maxBudget) * 340);
                return (
                  <g key={bar.label}>
                    <text x="0" y={bar.y + 15} className="fill-[#0C2D58] text-[12px] font-semibold">{bar.label}</text>
                    <rect x="140" y={bar.y} width={340} height="22" rx="4" fill="#F9F5E6" />
                    <rect x="140" y={bar.y} width={Math.max(4, w)} height="22" rx="4" fill={bar.color} />
                    <text x="490" y={bar.y + 15} className="fill-[#0C2D58] text-[12px] font-mono">
                      ₱{bar.value.toLocaleString()}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
            <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">Budget Line Items</h3>
            {hasPerm('programs.create') && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch(`/api/programs/${selectedProgramId}/budgets`, {
                    method: 'POST',
                    body: JSON.stringify({ ...budgetForm, plannedPhp: Number(budgetForm.plannedPhp) }),
                  });
                  setBudgetForm({ lineItem: '', category: 'Program Operations', plannedPhp: '25000', fundingSource: '' });
                  loadBoardData(selectedProgramId);
                }}
                className="grid gap-3 sm:grid-cols-4"
              >
                <input type="text" required placeholder="Budget line item" value={budgetForm.lineItem} onChange={(e) => setBudgetForm({ ...budgetForm, lineItem: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-xs sm:col-span-2" />
                <input type="number" required placeholder="Planned PHP" value={budgetForm.plannedPhp} onChange={(e) => setBudgetForm({ ...budgetForm, plannedPhp: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-xs font-mono tabular-nums" />
                <button type="submit" className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">Add Line Item</button>
              </form>
            )}

            <div className="divide-y divide-[#0C2D58]/10 text-xs">
              {budgets.map((b: any) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold text-[#0C2D58]">{b.line_item}</p>
                    <p className="text-[#0C2D58]/65">
                      {b.category} · Planned: <span className="font-mono">₱{Number(b.planned_php).toLocaleString()}</span> ·
                      Allocated: <span className="font-mono">₱{Number(b.allocated_php).toLocaleString()}</span> ·
                      Utilized: <span className="font-mono">₱{Number(b.utilized_php).toLocaleString()}</span> · {b.status}
                    </p>
                  </div>
                  {hasPerm('finance.verify') && b.status === 'Planned' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/programs/budgets/${b.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ allocatedPhp: b.planned_php, status: 'Approved' }),
                        });
                        loadBoardData(selectedProgramId);
                      }}
                      className="rounded-md bg-[#0C2D58] px-3 py-1 text-white font-semibold"
                    >
                      Approve Allocation
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* INDICATORS & BENEFICIARIES */}
      {subTab === 'indicators' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
                Measurable Impact Indicators (Planned vs Reported vs Verified)
              </h3>
              <p className="text-xs text-[#0C2D58]/70">
                Coordinator-submitted figures are recorded as Reported; only Program Director, Executive Director, or Compliance Officer verification advances Verified Impact.
              </p>
            </div>

            {hasPerm('programs.create') && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch(`/api/programs/${selectedProgramId}/indicators`, {
                    method: 'POST',
                    body: JSON.stringify({ ...indForm, plannedTarget: Number(indForm.plannedTarget), sdgNumber: fullData?.program?.primary_sdg }),
                  });
                  setIndForm({ indicatorName: '', unit: 'beneficiaries', plannedTarget: '100' });
                  loadBoardData(selectedProgramId);
                }}
                className="grid gap-3 sm:grid-cols-4"
              >
                <input type="text" required placeholder="Indicator name" value={indForm.indicatorName} onChange={(e) => setIndForm({ ...indForm, indicatorName: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-xs sm:col-span-2" />
                <input type="number" required placeholder="Planned Target" value={indForm.plannedTarget} onChange={(e) => setIndForm({ ...indForm, plannedTarget: e.target.value })} className="rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-xs font-mono tabular-nums" />
                <button type="submit" className="rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white">Add Indicator</button>
              </form>
            )}

            <div className="divide-y divide-[#0C2D58]/10 text-xs">
              {(fullData?.indicators || []).map((ind: any) => (
                <div key={ind.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold text-[#0C2D58]">{ind.indicator_name}</p>
                    <p className="font-mono text-[#0C2D58]/75 tabular-nums">
                      Planned Target: {ind.planned_target} {ind.unit} · Reported: {ind.reported_value} · Verified: {ind.verified_value} ({ind.verification_status})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {hasPerm('programs.create') && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/programs/indicators/${ind.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ reportedValue: Number(ind.reported_value || 0) + 10 }),
                          });
                          loadBoardData(selectedProgramId);
                        }}
                        className="rounded-md border border-[#0C2D58]/20 px-2.5 py-1 font-semibold text-[#0C2D58]"
                      >
                        Log +10 Reported
                      </button>
                    )}
                    {hasPerm('programs.approve') && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/programs/indicators/${ind.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ verifiedValue: ind.reported_value, verificationStatus: 'Verified' }),
                          });
                          loadBoardData(selectedProgramId);
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-[#0B6B2B] px-2.5 py-1 font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Verify Reported
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {hasPerm('outreach.beneficiaries.manage') && (
            <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-5">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-[#0B6B2B]" />
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
                    Beneficiary Service Delivery, Attendance &amp; Feedback (RA 10173 Protected)
                  </h3>
                  <p className="text-xs text-[#0C2D58]/70">
                    Strictly private to authorized Outreach, Social Services, and Governance personnel. Never exposed publicly.
                  </p>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch('/api/beneficiaries', {
                      method: 'POST',
                      body: JSON.stringify({ ...benForm, householdSize: Number(benForm.householdSize) }),
                    });
                    setBenForm({ fullName: '', contactInfo: '', householdSize: '4', needsCategory: 'Education / Skills', consentRecorded: true });
                    onAlert({ type: 'success', text: 'Beneficiary registered with RA 10173 consent verified.' });
                    loadBoardData(selectedProgramId);
                  }}
                  className="space-y-2.5 rounded-lg border border-[#0C2D58]/10 p-4 text-xs"
                >
                  <p className="font-semibold text-[#0C2D58]">Register Beneficiary</p>
                  <input type="text" required placeholder="Beneficiary Full Name" value={benForm.fullName} onChange={(e) => setBenForm({ ...benForm, fullName: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-1.5" />
                  <input type="text" placeholder="Contact Info (Barangay / Mobile)" value={benForm.contactInfo} onChange={(e) => setBenForm({ ...benForm, contactInfo: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-1.5" />
                  <input type="text" required placeholder="Needs Category" value={benForm.needsCategory} onChange={(e) => setBenForm({ ...benForm, needsCategory: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-1.5" />
                  <label className="flex items-center gap-2 text-[#0C2D58]/80">
                    <input type="checkbox" checked={benForm.consentRecorded} onChange={(e) => setBenForm({ ...benForm, consentRecorded: e.target.checked })} />
                    <span>RA 10173 Data Privacy Consent Obtained</span>
                  </label>
                  <button type="submit" className="rounded-lg bg-[#0C2D58] px-4 py-1.5 font-semibold text-white">Save Beneficiary</button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch('/api/beneficiaries/enrollments', {
                      method: 'POST',
                      body: JSON.stringify({
                        programId: selectedProgramId,
                        beneficiaryId: Number(enrollForm.beneficiaryId),
                        serviceDelivered: enrollForm.serviceDelivered,
                        attendanceCount: Number(enrollForm.attendanceCount),
                        trainingCompleted: enrollForm.trainingCompleted,
                        feedbackSummary: enrollForm.feedbackSummary,
                      }),
                    });
                    setEnrollForm({ beneficiaryId: '', serviceDelivered: '', attendanceCount: '1', trainingCompleted: false, feedbackSummary: '' });
                    onAlert({ type: 'success', text: 'Service delivery & attendance recorded for this program.' });
                    loadBoardData(selectedProgramId);
                  }}
                  className="space-y-2.5 rounded-lg border border-[#0C2D58]/10 p-4 text-xs"
                >
                  <p className="font-semibold text-[#0C2D58]">Log Program Service Delivery &amp; Attendance</p>
                  <select required value={enrollForm.beneficiaryId} onChange={(e) => setEnrollForm({ ...enrollForm, beneficiaryId: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-1.5">
                    <option value="">Select Registered Beneficiary...</option>
                    {beneficiaryData.beneficiaries.map((b) => (
                      <option key={b.id} value={b.id}>{b.beneficiary_code} · {b.full_name}</option>
                    ))}
                  </select>
                  <input type="text" required placeholder="Service / Training Delivered" value={enrollForm.serviceDelivered} onChange={(e) => setEnrollForm({ ...enrollForm, serviceDelivered: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-1.5" />
                  <input type="text" placeholder="Participant Feedback Summary" value={enrollForm.feedbackSummary} onChange={(e) => setEnrollForm({ ...enrollForm, feedbackSummary: e.target.value })} className="w-full rounded-lg border border-[#0C2D58]/20 px-3 py-1.5" />
                  <label className="flex items-center gap-2 text-[#0C2D58]/80">
                    <input type="checkbox" checked={enrollForm.trainingCompleted} onChange={(e) => setEnrollForm({ ...enrollForm, trainingCompleted: e.target.checked })} />
                    <span>Training Module Completed</span>
                  </label>
                  <button type="submit" className="rounded-lg bg-[#0B6B2B] px-4 py-1.5 font-semibold text-white">Record Service Delivery</button>
                </form>
              </div>

              <div className="divide-y divide-[#0C2D58]/10 text-xs">
                {beneficiaryData.enrollments.map((en) => (
                  <div key={en.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-semibold text-[#0C2D58]">{en.beneficiary_code} · {en.full_name}</p>
                      <p className="text-[#0C2D58]/70">
                        Service: {en.service_delivered} · Attendance: {en.attendance_count} · {en.training_completed ? 'Training Completed' : 'In Progress'}
                      </p>
                    </div>
                    {en.feedback_summary && <span className="text-[#0B6B2B] italic">“{en.feedback_summary}”</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
