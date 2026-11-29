import { useEffect, useState } from 'react';
import { Download, Printer, RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ORG_INFO } from '../shared/constants';

interface AdminImpactDashboardProps {
  hasPerm: (key: string) => boolean;
  onAlert: (alert: { type: 'success' | 'error'; text: string } | null) => void;
}

export function AdminImpactDashboard({ hasPerm, onAlert }: AdminImpactDashboardProps) {
  const [data, setData] = useState<{ sdgBreakdown: any[]; totals: any } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ sdgBreakdown: any[]; totals: any }>('/api/impact/sdg-dashboard');
      setData(res);
    } catch (err: any) {
      onAlert({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const t = data?.totals || {};
  const breakdown = data?.sdgBreakdown || [];
  const maxProgCount = Math.max(
    1,
    ...breakdown.map((b) => Math.max(Number(b.totalPrograms || 0), Number(b.approvedOperationalCount || 0))),
  );
  const maxOutcomeVal = Math.max(
    1,
    ...breakdown.map((b) => Math.max(Number(b.plannedTarget || 0), Number(b.reportedValue || 0), Number(b.verifiedValue || 0))),
  );

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#0C2D58]/12 bg-white p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6B2B]">
            {ORG_INFO.legalName} · Reg. No. {ORG_INFO.regNumber}
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#0C2D58]">
            17-SDG Impact &amp; Verification Dashboard
          </h2>
          <p className="mt-1 text-xs text-[#0C2D58]/75">
            Strict separation between <strong>Planned / Template</strong> figures, <strong>Reported</strong> field logs, and <strong>Verified</strong> institutional outcomes. Zero simulated or fabricated metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#0C2D58]/20 px-3 py-2 text-xs font-semibold text-[#0C2D58] hover:bg-[#F9F5E6]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {hasPerm('reports.export') && (
            <>
              <a
                href="/api/reports/sdg-export?format=csv"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#0B6B2B] px-3 py-2 text-xs font-semibold text-[#0B6B2B] hover:bg-[#0B6B2B]/5"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </a>
              <a
                href="/api/reports/sdg-export?format=excel"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#0C2D58] px-3 py-2 text-xs font-semibold text-[#0C2D58] hover:bg-[#0C2D58]/5"
              >
                <Download className="h-3.5 w-3.5" /> Excel
              </a>
              <a
                href="/api/reports/sdg-export?format=json"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#B08D22] px-3 py-2 text-xs font-semibold text-[#8A6D14] hover:bg-[#F9F5E6]"
              >
                <Download className="h-3.5 w-3.5" /> JSON
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#0B6B2B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
              >
                <Printer className="h-3.5 w-3.5" /> Print PDF
              </button>
            </>
          )}
        </div>
      </div>

      {/* 4 Separated KPI Strips: Planned vs Approved/Operational vs Reported vs Verified */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0C2D58]/60">
            1. Planned / Template Baseline
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0C2D58] tabular-nums">
            {Number(t.templateCatalogCount || 0)} Templates
          </p>
          <p className="mt-1 font-mono text-xs text-[#0C2D58]/75 tabular-nums">
            Planned Budget: ₱{Number(t.totalPlannedBudgetPhp || 0).toLocaleString()}
          </p>
          <p className="font-mono text-xs text-[#0C2D58]/75 tabular-nums">
            Planned Indicator Targets: {Number(t.totalPlannedTargets || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0B6B2B]">
            2. Approved / Operational
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0B6B2B] tabular-nums">
            {Number(t.approvedPublicProgramsCount || 0)} Published
          </p>
          <p className="mt-1 font-mono text-xs text-[#0C2D58]/75 tabular-nums">
            AI Track Programs: {Number(t.aiProgramsCount || 0)}
          </p>
          <p className="font-mono text-xs text-[#0C2D58]/75 tabular-nums">
            Allocated Budget: ₱{Number(t.totalAllocatedBudgetPhp || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B08D22]">
            3. Reported (Pending Audit)
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#B08D22] tabular-nums">
            {Number(t.totalReportedOutcomes || 0).toLocaleString()} Units
          </p>
          <p className="mt-1 font-mono text-xs text-[#0C2D58]/75 tabular-nums">
            Enrolled Beneficiaries: {Number(t.enrolledBeneficiariesCount || 0).toLocaleString()}
          </p>
          <p className="font-mono text-xs text-[#0C2D58]/75 tabular-nums">
            Utilized Spend: ₱{Number(t.totalUtilizedBudgetPhp || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-[#0B6B2B]/30 bg-[#FCFBF5] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0B6B2B]">
            4. Verified Outcomes &amp; Funds
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0B6B2B] tabular-nums">
            {Number(t.totalVerifiedOutcomes || 0).toLocaleString()} Verified
          </p>
          <p className="mt-1 font-mono text-xs text-[#0C2D58]/80 tabular-nums">
            Verified Donations: ₱{Number(t.verifiedDonationsPhp || 0).toLocaleString()}
          </p>
          <p className="font-mono text-xs text-[#0C2D58]/80 tabular-nums">
            Received Grants: ₱{Number(t.verifiedGrantsReceivedPhp || 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Custom SVG Visualization: 17-SDG Program Coverage (Templates vs Approved Operational) */}
      <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
              17-SDG Portfolio Coverage: Templates vs. Approved Public Programs
            </h3>
            <p className="text-xs text-[#0C2D58]/70">
              Visualizes all 17 UN Sustainable Development Goals across seeded/drafted templates vs. director-approved active programs.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#0C2D58]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#0C2D58]/25" /> Planned / Templates
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#0B6B2B]" /> Approved Operational
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 850 220"
            className="h-56 w-full min-w-[640px]"
            role="img"
            aria-label="17-SDG portfolio distribution chart"
          >
            <line x1="35" y1="175" x2="835" y2="175" stroke="#0C2D58" strokeOpacity="0.18" strokeWidth="1" />
            {breakdown.map((b, i) => {
              const xBase = 42 + i * 46;
              const templateH = Math.round((Number(b.totalPrograms || 0) / maxProgCount) * 140);
              const approvedH = Math.round((Number(b.approvedOperationalCount || 0) / maxProgCount) * 140);
              return (
                <g key={b.sdgNumber}>
                  {/* Total/Template bar */}
                  <rect
                    x={xBase}
                    y={175 - templateH}
                    width="16"
                    height={Math.max(2, templateH)}
                    fill={b.colorHex || '#0C2D58'}
                    fillOpacity="0.32"
                    rx="2"
                  />
                  {/* Approved Operational bar */}
                  <rect
                    x={xBase + 18}
                    y={175 - approvedH}
                    width="16"
                    height={Math.max(2, approvedH)}
                    fill="#0B6B2B"
                    rx="2"
                  />
                  <text
                    x={xBase + 17}
                    y={170 - Math.max(templateH, approvedH)}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#0C2D58"
                    fontFamily="monospace"
                  >
                    {b.totalPrograms}/{b.approvedOperationalCount}
                  </text>
                  <text
                    x={xBase + 17}
                    y="194"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill="#0C2D58"
                    fontFamily="monospace"
                  >
                    S{String(b.sdgNumber).padStart(2, '0')}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 17-SDG Detailed Breakdown Table */}
      <div className="rounded-xl border border-[#0C2D58]/12 bg-white p-6 space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#0C2D58]">
          SDG-by-SDG Planned, Reported &amp; Verified Registry
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#0C2D58]/15 text-[#0C2D58]/70">
                <th className="py-2 pr-3 font-semibold">SDG</th>
                <th className="py-2 pr-3 font-semibold">Templates</th>
                <th className="py-2 pr-3 font-semibold">Approved Public</th>
                <th className="py-2 pr-3 font-semibold">AI Track</th>
                <th className="py-2 pr-3 text-right font-semibold">Planned Budget (PHP)</th>
                <th className="py-2 pr-3 text-right font-semibold">Planned Target</th>
                <th className="py-2 pr-3 text-right font-semibold">Reported</th>
                <th className="py-2 text-right font-semibold">Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0C2D58]/10">
              {breakdown.map((b) => {
                const verifiedPct = b.plannedTarget > 0 ? Math.min(100, Math.round((b.verifiedValue / maxOutcomeVal) * 100)) : 0;
                return (
                  <tr key={b.sdgNumber} className="hover:bg-[#FCFBF5]">
                    <td className="py-2.5 pr-3">
                      <span className="inline-flex items-center gap-2 font-medium text-[#0C2D58]">
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0"
                          style={{ backgroundColor: b.colorHex }}
                        />
                        <span className="font-mono font-semibold">{b.code}</span> {b.shortName}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-[#0C2D58]">{b.templateCount}</td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums font-semibold text-[#0B6B2B]">
                      {b.approvedOperationalCount}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-[#0C2D58]/80">{b.aiProgramsCount}</td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#0C2D58]">
                      ₱{Number(b.plannedBudgetPhp || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#0C2D58]/80">
                      {Number(b.plannedTarget || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#B08D22]">
                      {Number(b.reportedValue || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#0B6B2B]">
                      {Number(b.verifiedValue || 0).toLocaleString()}
                      {verifiedPct > 0 ? ` (${verifiedPct}%)` : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
