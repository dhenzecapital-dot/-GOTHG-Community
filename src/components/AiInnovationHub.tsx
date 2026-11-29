import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BookOpenCheck,
  Building2,
  Cpu,
  FlaskConical,
  HeartHandshake,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { AI_AGENTS_CATALOG, AI_INNOVATION_MODULES, ORG_INFO } from '../shared/constants';
import type { AuthUserSummary } from './HeaderFooter';

interface ModuleNode {
  id: string;
  groupName: string;
  shortTitle: string;
  subtitle: string;
  icon: typeof HeartHandshake;
  x: number;
  y: number;
}

const NODE_COORDS: Record<string, { x: number; y: number; icon: typeof HeartHandshake }> = {
  enablement: { x: 160, y: 78, icon: Building2 },
  research: { x: 560, y: 78, icon: FlaskConical },
  academy: { x: 105, y: 210, icon: BookOpenCheck },
  workforce: { x: 615, y: 210, icon: Workflow },
  social: { x: 160, y: 342, icon: HeartHandshake },
  responsible: { x: 560, y: 342, icon: ShieldCheck },
};

const NETWORK_MODULES: ModuleNode[] = AI_INNOVATION_MODULES.map((mod) => ({
  id: mod.id,
  groupName: mod.name,
  shortTitle: mod.shortTitle,
  subtitle: mod.description,
  icon: NODE_COORDS[mod.id]?.icon || Cpu,
  x: NODE_COORDS[mod.id]?.x || 160,
  y: NODE_COORDS[mod.id]?.y || 78,
}));

export function AiInnovationHub({
  user,
  onNavigate,
  onOpenAuth,
}: {
  user: AuthUserSummary | null;
  onNavigate: (path: string) => void;
  onOpenAuth: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>(NETWORK_MODULES[0].id);

  const selectedModule = NETWORK_MODULES.find((m) => m.id === selectedId) || NETWORK_MODULES[0];
  const moduleAgents = AI_AGENTS_CATALOG.filter((a) => a.assistantGroup === selectedModule.groupName);

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="glass-navy relative overflow-hidden rounded-2xl p-5 text-[#F9F5E6] sm:rounded-3xl sm:p-8 lg:p-12">
        <div className="gold-hairline absolute inset-x-8 top-0 opacity-80 sm:inset-x-12" />

        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
          {/* Left: Interactive 6-Module AI Network Topology */}
          <div className="min-w-0 lg:col-span-7">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#D4AF37]">
              {ORG_INFO.aiInitiativeName} · Initiative of {ORG_INFO.legalName}
            </p>
            <h2 className="mt-2 font-serif text-[clamp(1.5rem,5vw,2.25rem)] leading-tight font-semibold text-white">
              Six AI Innovation Modules &amp; 18 Specialized Agents
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#F9F5E6]/85">
              Supporting all six GOTHG program divisions under human oversight—no AI agent may independently approve grants, disburse funds, alter permissions, or publish sensitive records.
            </p>

            {/* Luminous Interactive SVG Network Topology */}
            <div className="mt-6 rounded-2xl border border-[#D4AF37]/25 bg-[#071C38]/75 p-3.5 sm:mt-7 sm:p-6">
              <svg
                viewBox="0 0 720 420"
                className="hidden h-auto w-full sm:block"
                role="img"
                aria-label="Interactive GOTHG AI Innovation Network Diagram"
              >
                <defs>
                  <radialGradient id="coreHubGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.65" />
                    <stop offset="55%" stopColor="#0B6B2B" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#0C2D58" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <circle cx="360" cy="210" r="142" fill="none" stroke="#D4AF37" strokeOpacity="0.16" strokeDasharray="3 6" />
                <circle cx="360" cy="210" r="88" fill="none" stroke="#43B649" strokeOpacity="0.22" />

                {NETWORK_MODULES.map((mod) => {
                  const isActive = mod.id === selectedId;
                  return (
                    <g key={`edge-${mod.id}`}>
                      <line
                        x1="360"
                        y1="210"
                        x2={mod.x}
                        y2={mod.y}
                        stroke={isActive ? '#D4AF37' : '#43B649'}
                        strokeOpacity={isActive ? 0.9 : 0.28}
                        strokeWidth={isActive ? 2.4 : 1.2}
                      />
                      {isActive && !prefersReducedMotion && (
                        <line
                          x1="360"
                          y1="210"
                          x2={mod.x}
                          y2={mod.y}
                          stroke="#F9F5E6"
                          strokeWidth="2"
                          strokeOpacity="0.75"
                          className="animate-network-flow"
                        />
                      )}
                    </g>
                  );
                })}

                <circle cx="360" cy="210" r="76" fill="url(#coreHubGlow)" />
                <circle cx="360" cy="210" r="48" fill="#0B6B2B" stroke="#D4AF37" strokeWidth="2" />
                <text x="360" y="205" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="Playfair Display, serif">
                  GOTHG
                </text>
                <text x="360" y="222" textAnchor="middle" fill="#D4AF37" fontSize="9.5" fontWeight="600" letterSpacing="1">
                  AI CORE
                </text>

                {NETWORK_MODULES.map((mod) => {
                  const isActive = mod.id === selectedId;
                  return (
                    <g
                      key={mod.id}
                      onClick={() => setSelectedId(mod.id)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${mod.groupName}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(mod.id);
                        }
                      }}
                    >
                      <rect
                        x={mod.x - 98}
                        y={mod.y - 24}
                        width="196"
                        height="48"
                        rx="12"
                        fill={isActive ? '#0B6B2B' : '#0C2D58'}
                        fillOpacity={isActive ? 0.96 : 0.88}
                        stroke="#D4AF37"
                        strokeOpacity={isActive ? 0.95 : 0.35}
                        strokeWidth={isActive ? 2 : 1}
                      />
                      <circle cx={mod.x - 78} cy={mod.y} r="4.5" fill={isActive ? '#D4AF37' : '#43B649'} />
                      <text
                        x={mod.x - 66}
                        y={mod.y + 4}
                        fill="#FFFFFF"
                        fontSize="10.8"
                        fontWeight={isActive ? '700' : '500'}
                      >
                        {mod.shortTitle}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="grid grid-cols-1 gap-2 sm:mt-4 sm:grid-cols-2 md:grid-cols-3 lg:hidden">
                {NETWORK_MODULES.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setSelectedId(mod.id)}
                    className={`min-h-10 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                      selectedId === mod.id
                        ? 'border-[#D4AF37] bg-[#0B6B2B] text-white'
                        : 'border-white/15 bg-white/5 text-[#F9F5E6]/85 hover:border-[#D4AF37]/50'
                    }`}
                  >
                    {mod.shortTitle}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Selected Module & Agents */}
          <div className="min-w-0 lg:col-span-5">
            <motion.div
              key={selectedModule.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28 }}
              className="rounded-2xl border border-[#D4AF37]/30 bg-white/6 p-5 backdrop-blur-md sm:p-7"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B6B2B] ring-1 ring-[#D4AF37]/60">
                    <selectedModule.icon className="h-5 w-5 text-[#D4AF37]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#D4AF37]">Active AI Module</p>
                    <h3 className="font-serif text-base font-semibold text-white sm:text-lg">{selectedModule.groupName}</h3>
                  </div>
                </div>
                <Cpu className="h-5 w-5 text-[#43B649] shrink-0" />
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#F9F5E6]/85">{selectedModule.subtitle}</p>

              <div className="mt-5 max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                <p className="text-xs font-semibold tracking-wide text-[#D4AF37]">
                  Specialized Agents in Module ({moduleAgents.length})
                </p>
                {moduleAgents.map((agent) => (
                  <div
                    key={agent.agentCode}
                    className="rounded-xl border border-white/10 bg-[#071C38]/60 px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-white">{agent.name}</span>
                      <span className="font-mono text-[#D4AF37]">{agent.agentCode}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#F9F5E6]/80">{agent.description}</p>
                    <p className="mt-1.5 text-[11px] text-[#43B649]">
                      {agent.requiresHumanApproval
                        ? 'Human Approval Gate Required'
                        : 'Advisory Support · Audited'}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-5">
                <button
                  type="button"
                  onClick={() => onNavigate('/ai-network')}
                  className="text-xs font-semibold text-[#D4AF37] hover:underline"
                >
                  Explore Full 18-Agent Directory →
                </button>
                <button
                  type="button"
                  onClick={() => (user ? onNavigate('/portal') : onOpenAuth())}
                  className="btn-gold-glow inline-flex items-center gap-2 rounded-lg bg-[#0B6B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#074C1E]"
                >
                  {user ? 'Open AI Orchestrator' : 'Sign In for Portal'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
