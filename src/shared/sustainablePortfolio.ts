export interface SustainableInitiativeSpec {
  programCode: string;
  programNumber: string;
  title: string;
  shortDescription: string;
  developmentProblem: string;
  proposedSolution: string;
  developmentSector: string;
  sdgNumbers: number[];
  sdgTargets: string[];
  divisionId: number;
  objectives: string[];
  targetBeneficiaries: string;
  proposedActivities: string[];
  expectedOutcomes: string;
  measurableIndicators: string[];
  potentialFundingThemes: string[];
  partnershipOpportunities: string[];
  status: string;
  projectLocation: string;
  projectDuration: string;
  indicativeBudgetLabel: string;
  projectReadiness: string;
  meFramework: string;
  isAiInitiative: boolean;
  isAdditional: boolean;
}

export const SUSTAINABLE_COMMITMENTS: string[] = [
  'Reducing poverty and improving access to essential services',
  'Promoting quality education and lifelong learning',
  'Creating sustainable employment and livelihood opportunities',
  'Strengthening community health and social protection',
  'Advancing responsible artificial intelligence and digital innovation',
  'Protecting the environment and building climate resilience',
  'Empowering women, youth, senior citizens, and underserved communities',
  'Promoting transparency, accountability, and measurable development outcomes',
];

export const PARTNERSHIP_CATEGORIES: string[] = [
  'International development agencies',
  'Multilateral institutions',
  'Government agencies',
  'Local government units',
  'International and local foundations',
  'Corporate social responsibility programs',
  'Academic and research institutions',
  'Technology and innovation partners',
  'NGOs and civil society organizations',
  'Responsible impact investors',
  'Social enterprises',
];

export const PARTNERSHIP_OPPORTUNITY_CARDS = [
  {
    id: 'grant-funding',
    title: 'Grant Funding',
    description:
      'Support for community-based projects, education, social services, environmental protection, and development initiatives.',
  },
  {
    id: 'technical-assistance',
    title: 'Technical Assistance',
    description:
      'Expertise, professional services, research, training, and institutional capacity-building.',
  },
  {
    id: 'csr',
    title: 'Corporate Social Responsibility',
    description:
      'Collaborative projects that generate measurable social and environmental benefits.',
  },
  {
    id: 'research-innovation',
    title: 'Research and Innovation',
    description:
      'Joint development of AI applications, digital solutions, sustainable technologies, and community research.',
  },
  {
    id: 'in-kind',
    title: 'In-Kind Contributions',
    description:
      'Equipment, educational materials, technology, professional services, and other resources.',
  },
  {
    id: 'strategic-partnerships',
    title: 'Strategic Partnerships',
    description:
      'Long-term cooperation with organizations pursuing inclusive and sustainable development.',
  },
] as const;

export const MAIN_SUSTAINABLE_PROGRAMS: SustainableInitiativeSpec[] = [
  {
    programCode: 'DEV-01',
    programNumber: '01',
    title: 'Community Food Security & Sustainable Agriculture',
    shortDescription:
      'Strengthen community food security through sustainable agriculture, community gardens, climate-smart farming, agricultural education, food processing, and support for smallholder farmers.',
    developmentProblem:
      'Rising food prices, seasonal typhoons, and limited access to climate-resilient farming inputs create persistent food vulnerability for low-income households and smallholder farmers.',
    proposedSolution:
      'Establish community-managed organic garden hubs, climate-smart agronomy training, post-harvest food preservation workshops, and cooperative market linkages.',
    developmentSector: 'Food Security & Agriculture',
    sdgNumbers: [1, 2, 8, 12, 13, 15],
    sdgTargets: ['2.1 Safe & nutritious food access', '2.4 Resilient agricultural practices', '12.3 Food loss reduction'],
    divisionId: 6,
    objectives: [
      'Improve local food availability',
      'Support sustainable agricultural practices',
      'Strengthen rural livelihoods',
      'Reduce food insecurity',
      'Promote environmentally responsible farming',
    ],
    targetBeneficiaries:
      'Smallholder farmers, rural families, community cooperatives, low-income households, and agricultural workers.',
    proposedActivities: [
      'Establish urban and peri-urban community garden demonstration plots',
      'Deliver climate-smart farming, composting, and soil health workshops',
      'Organize community seed-saving and heirloom seedling exchanges',
      'Train household cooperatives in hygienic food processing and preservation',
      'Facilitate farm-to-community nutrition pantry distribution networks',
    ],
    expectedOutcomes:
      'Expanded household access to nutritious produce, improved climate-smart farming adoption, and diversified rural livelihood resilience (outcomes verified only after field audits).',
    measurableIndicators: [
      'Number of active community garden plots established (Target: To be set during site scoping)',
      'Smallholder farmers & households trained in climate-smart practices (Verified post-cohort)',
      'Kilograms of organic compost & fresh produce harvested (Tracked via field logs)',
    ],
    potentialFundingThemes: [
      'Food security',
      'Agricultural development',
      'Rural livelihoods',
      'Climate-smart agriculture',
      'Nutrition',
    ],
    partnershipOpportunities: [
      'Agricultural extension agencies & state universities',
      'Farmer cooperatives & sustainable seed banks',
      'Nutrition & food-security NGOs and CSR sponsors',
    ],
    status: 'Proposed / Open for Partnership',
    projectLocation: 'Philippine Community Chapters (Site Scoping Pending)',
    projectDuration: '12–24 Months (Indicative Schedule)',
    indicativeBudgetLabel: 'Pending formal grant scoping & site bill of quantities (PHP)',
    projectReadiness: 'Concept & Scoping Stage — Ready for Co-Design',
    meFramework:
      'Baseline household food-access survey, seasonal harvest ledger, quarterly participatory monitoring, and independent verification prior to reporting.',
    isAiInitiative: false,
    isAdditional: false,
  },
  {
    programCode: 'DEV-02',
    programNumber: '02',
    title: 'Renewable Energy & Green Communities',
    shortDescription:
      'Develop sustainable community energy initiatives through renewable energy education, solar energy projects, energy efficiency, and green infrastructure.',
    developmentProblem:
      'High electricity costs and storm-related grid outages disrupt community learning centers, emergency coordination, and small neighborhood services.',
    proposedSolution:
      'Deploy solar photovoltaic micro-installations on community facilities paired with energy-efficiency audits and local clean-energy maintenance training.',
    developmentSector: 'Clean Energy & Green Infrastructure',
    sdgNumbers: [7, 9, 11, 13],
    sdgTargets: ['7.1 Reliable modern energy', '7.2 Renewable energy share', '11.b Sustainable resilient buildings'],
    divisionId: 6,
    objectives: [
      'Promote clean energy access',
      'Reduce energy consumption',
      'Strengthen community energy resilience',
      'Support sustainable infrastructure',
    ],
    targetBeneficiaries:
      'Community facilities, educational centers, underserved communities, and local organizations.',
    proposedActivities: [
      'Conduct facility energy audits and LED/efficient appliance retrofits',
      'Design and install community solar micro-hubs for learning & relief centers',
      'Host practical solar maintenance and renewable energy literacy workshops',
      'Establish green passive-cooling landscaping and rainwater shading around pavilions',
    ],
    expectedOutcomes:
      'Reliable clean backup power for community learning and relief centers, lower operational energy costs, and trained local clean-energy stewards.',
    measurableIndicators: [
      'Community facilities equipped with verified solar capacity (kW)',
      'Estimated electricity consumption reduction documented via utility meters',
      'Participants completing renewable energy literacy sessions',
    ],
    potentialFundingThemes: [
      'Renewable energy',
      'Climate action',
      'Clean technology',
      'Energy efficiency',
      'Green infrastructure',
    ],
    partnershipOpportunities: [
      'Clean-energy engineering firms & solar equipment donors',
      'Climate finance institutions & green infrastructure foundations',
      'Local electric cooperatives & LGU engineering offices',
    ],
    status: 'Proposed / Open for Partnership',
    projectLocation: 'Community Facilities & Learning Hubs (Site Assessment Pending)',
    projectDuration: '12–18 Months (Indicative Schedule)',
    indicativeBudgetLabel: 'Pending engineering feasibility & equipment quotation (PHP)',
    projectReadiness: 'Feasibility & Technical Scoping Stage',
    meFramework:
      'Smart inverter generation logs, baseline vs. post-retrofit kWh utility tracking, and annual preventive maintenance inspection records.',
    isAiInitiative: false,
    isAdditional: false,
  },
  {
    programCode: 'DEV-03',
    programNumber: '03',
    title: 'Education, Skills & Future Workforce Development',
    shortDescription:
      'Provide education, scholarships, vocational training, digital literacy, entrepreneurship education, and workforce development opportunities.',
    developmentProblem:
      'Financial barriers, uneven digital access, and rapidly evolving workplace requirements leave youth and adult learners underserved in career readiness.',
    proposedSolution:
      'Deliver structured scholarships, TESDA-aligned vocational pathways, digital workplace literacy, and mentored career transition workshops.',
    developmentSector: 'Education & Workforce',
    sdgNumbers: [4, 5, 8, 10],
    sdgTargets: ['4.4 Technical & vocational skills', '4.5 Equal education access', '8.6 Youth employment'],
    divisionId: 3,
    objectives: [
      'Improve access to education',
      'Develop employable skills',
      'Strengthen digital literacy',
      'Promote lifelong learning',
      'Support youth employment',
    ],
    targetBeneficiaries:
      'Students, unemployed youth, women, working adults, and underserved communities.',
    proposedActivities: [
      'Administer transparent merit-and-need community scholarship cohorts',
      'Run hands-on digital office productivity and communication bootcamps',
      'Coordinate vocational trade workshops with accredited training mentors',
      'Facilitate career coaching, CV clinics, and ethical entrepreneurship modules',
    ],
    expectedOutcomes:
      'Higher completion rates among supported learners, verified technical competencies, and strengthened employability pathways.',
    measurableIndicators: [
      'Learners enrolled and completing verified training cohorts',
      'Authorized completion certificates issued through GOTHG registry',
      '6-month post-training placement or enterprise transition follow-ups',
    ],
    potentialFundingThemes: [
      'Education',
      'Workforce development',
      'Digital skills',
      'Scholarships',
      'STEM education',
      'Youth empowerment',
    ],
    partnershipOpportunities: [
      'Academic institutions, vocational schools & scholarship foundations',
      'Corporate talent development & CSR education funds',
      'Local youth councils & community libraries',
    ],
    status: 'Proposed / Active Scoping',
    projectLocation: 'GOTHG Education & Training Centers & Partner Schools',
    projectDuration: '12 Months per Cohort (Indicative)',
    indicativeBudgetLabel: 'Pending scholarship slot allocation & partner co-funding (PHP)',
    projectReadiness: 'Curriculum Framework Ready — Seeking Scholarship Partners',
    meFramework:
      'Enrollment attendance tracking, competency assessments, verified certificate issuance logs, and post-cohort tracer surveys.',
    isAiInitiative: false,
    isAdditional: false,
  },
  {
    programCode: 'DEV-04',
    programNumber: '04',
    title: 'Community Health, Wellness & Social Protection',
    shortDescription:
      'Support community wellness through health education, nutrition programs, senior citizen support, disability inclusion, social services, and healthcare referral coordination.',
    developmentProblem:
      'Senior citizens, persons with disabilities, and low-income families frequently face isolation, nutritional gaps, and fragmented navigation to public health services.',
    proposedSolution:
      'Operate non-clinical wellness literacy circles, household nutrition support, senior companionship, disability-inclusive care, and structured referrals to licensed clinics.',
    developmentSector: 'Healthcare, Wellness & Social Care',
    sdgNumbers: [1, 3, 5, 10],
    sdgTargets: ['3.4 Mental well-being', '3.8 Preventive health access', '10.2 Social inclusion'],
    divisionId: 4,
    objectives: [
      'Improve community health awareness',
      'Promote preventive health education',
      'Support vulnerable populations',
      'Strengthen community social protection',
    ],
    targetBeneficiaries:
      'Senior citizens, children, families, persons with disabilities, and underserved communities.',
    proposedActivities: [
      'Host preventive health, maternal nutrition, and mental wellness education forums',
      'Run weekly senior citizen fellowship, mobility, and wellness check-in circles',
      'Coordinate verified referrals to licensed barangay health centers and hospitals',
      'Provide accessible social-protection navigation and family care support',
    ],
    expectedOutcomes:
      'Improved preventive health literacy, reduced isolation among seniors and PWDs, and timely linkages to licensed public medical care (non-clinical scope).',
    measurableIndicators: [
      'Community members attending preventive wellness & nutrition workshops',
      'Senior citizens and PWDs supported via regular fellowship & care referrals',
      'Documented referral completions with licensed partner health facilities',
    ],
    potentialFundingThemes: [
      'Public health',
      'Social protection',
      'Nutrition',
      'Community wellness',
      'Inclusive services',
    ],
    partnershipOpportunities: [
      'Municipal/barangay health offices & licensed medical volunteer networks',
      'Senior citizen associations & disability advocacy groups',
      'Nutrition & family-welfare foundations',
    ],
    status: 'Proposed / Open for Partnership',
    projectLocation: 'Community Care Centers & Barangay Outreach Sites',
    projectDuration: '12 Months (Ongoing Care Cycle)',
    indicativeBudgetLabel: 'Pending partner clinic & nutrition kit scoping (PHP)',
    projectReadiness: 'Safeguard Protocol Defined (Non-Clinical Referral Scope)',
    meFramework:
      'RA 10173-compliant confidential intake records, attendance tallies, referral follow-up logs, and quarterly participant feedback.',
    isAiInitiative: false,
    isAdditional: false,
  },
  {
    programCode: 'DEV-05',
    programNumber: '05',
    title: 'Climate Resilience & Disaster Preparedness',
    shortDescription:
      'Strengthen community preparedness and resilience through disaster risk reduction, emergency preparedness education, climate adaptation, and community recovery initiatives.',
    developmentProblem:
      'Philippine communities face recurring typhoons, flooding, and climate shocks that disproportionately impact vulnerable households lacking preparedness plans.',
    proposedSolution:
      'Train barangay-linked volunteer response teams, distribute household emergency preparedness plans, organize resilient hub readiness, and coordinate recovery logistics.',
    developmentSector: 'Climate & Disaster Resilience',
    sdgNumbers: [11, 13, 15, 17],
    sdgTargets: ['11.5 Disaster risk reduction', '13.1 Climate hazard resilience', '13.3 Climate education'],
    divisionId: 6,
    objectives: [
      'Improve disaster preparedness',
      'Strengthen community resilience',
      'Promote climate adaptation',
      'Support emergency coordination',
      'Reduce disaster-related vulnerabilities',
    ],
    targetBeneficiaries:
      'Disaster-prone communities, vulnerable households, community volunteers, and local organizations.',
    proposedActivities: [
      'Conduct household emergency go-bag and family evacuation planning workshops',
      'Train community volunteers in basic first-aid coordination and relief logistics',
      'Establish early-warning communication trees for seniors and vulnerable residents',
      'Coordinate pre-positioned community relief supply checklists with local LGUs',
    ],
    expectedOutcomes:
      'Faster, safer neighborhood emergency readiness, trained volunteer response cohorts, and stronger church-LGU disaster coordination.',
    measurableIndicators: [
      'Community volunteers completing DRRM preparedness orientations',
      'Households equipped with documented family emergency plans',
      'Joint community evacuation & readiness drills conducted annually',
    ],
    potentialFundingThemes: [
      'Climate adaptation',
      'Disaster risk reduction',
      'Resilience',
      'Emergency preparedness',
      'Recovery',
    ],
    partnershipOpportunities: [
      'Local Disaster Risk Reduction & Management Offices (LDRRMOs)',
      'International humanitarian & disaster-relief agencies',
      'Emergency communications & solar lighting donors',
    ],
    status: 'Proposed / Open for Partnership',
    projectLocation: 'Disaster-Prone Barangays & Community Sanctuary Hubs',
    projectDuration: '12–24 Months (Indicative Schedule)',
    indicativeBudgetLabel: 'Pending LGU DRRMO coordination & kit procurement estimate (PHP)',
    projectReadiness: 'Concept & Volunteer Mobilization Framework Ready',
    meFramework:
      'Drill readiness checklists, volunteer training attendance rosters, pre-positioned inventory audits, and after-action reviews.',
    isAiInitiative: false,
    isAdditional: false,
  },
  {
    programCode: 'DEV-06',
    programNumber: '06',
    title: 'Environmental Conservation & Circular Economy',
    shortDescription:
      'Promote environmental sustainability through water conservation, waste reduction, recycling, biodiversity protection, reforestation, and responsible resource management.',
    developmentProblem:
      'Unmanaged solid waste, watershed degradation, and loss of native tree cover threaten urban and rural environmental health.',
    proposedSolution:
      'Mobilize community composting, materials recovery education, native tree nurseries, watershed cleanups, and circular stewardship partnerships.',
    developmentSector: 'Environment & Circular Economy',
    sdgNumbers: [6, 11, 12, 14, 15],
    sdgTargets: ['12.5 Waste reduction & recycling', '15.1 Ecosystem conservation', '6.4 Water efficiency'],
    divisionId: 6,
    objectives: [
      'Protect natural resources',
      'Reduce waste and pollution',
      'Promote sustainable consumption',
      'Improve environmental awareness',
      'Support biodiversity conservation',
    ],
    targetBeneficiaries:
      'Communities, schools, environmental volunteers, local organizations, and future generations.',
    proposedActivities: [
      'Operate community organic composting and segregated recycling drop-off hubs',
      'Maintain native tree seedling nurseries and watershed reforestation drives',
      'Deliver school and family eco-stewardship workshops aligned with RA 9003',
      'Implement rainwater harvesting and water-conservation demonstration sites',
    ],
    expectedOutcomes:
      'Measurable diversion of organic and recyclable waste, restored community green buffers, and sustained youth environmental stewardship.',
    measurableIndicators: [
      'Native tree seedlings propagated and planted (tracked with survival audits)',
      'Kilograms of composted organics and sorted recyclables diverted',
      'Schools and households participating in circular stewardship programs',
    ],
    potentialFundingThemes: [
      'Environmental protection',
      'Biodiversity',
      'Water conservation',
      'Waste management',
      'Circular economy',
    ],
    partnershipOpportunities: [
      'DENR / local environment offices & watershed alliances',
      'Schools, youth eco-clubs & circular economy enterprises',
      'Biodiversity & conservation foundations',
    ],
    status: 'Proposed / Open for Partnership',
    projectLocation: 'Local Watersheds, Eco-Nurseries & Community Campuses',
    projectDuration: '12–36 Months (Multi-Season Stewardship)',
    indicativeBudgetLabel: 'Pending nursery & materials recovery setup costing (PHP)',
    projectReadiness: 'Concept & Volunteer Stewardship Design Ready',
    meFramework:
      'Monthly waste-diversion weight logs, geo-tagged seedling survival checks, and quarterly environmental stewardship reviews.',
    isAiInitiative: false,
    isAdditional: false,
  },
  {
    programCode: 'DEV-07',
    programNumber: '07',
    title: 'Inclusive Livelihood & Social Enterprise Development',
    shortDescription:
      'Support sustainable livelihoods through entrepreneurship training, cooperative development, financial literacy, microenterprise support, and community-based business development.',
    developmentProblem:
      'Microentrepreneurs, women-led households, and informal workers often lack bookkeeping skills, cooperative scale, and fair market access.',
    proposedSolution:
      'Provide practical financial literacy, social-enterprise incubation, cooperative governance mentorship, and ethical market readiness support.',
    developmentSector: 'Livelihood & Social Enterprise',
    sdgNumbers: [1, 5, 8, 9, 10],
    sdgTargets: ['8.3 Entrepreneurship & MSME growth', '5.5 Women economic leadership', '1.4 Economic resource access'],
    divisionId: 2,
    objectives: [
      'Improve household income opportunities',
      'Strengthen entrepreneurship',
      'Promote inclusive economic growth',
      'Support women-led enterprises',
      'Encourage sustainable business practices',
    ],
    targetBeneficiaries:
      'Microentrepreneurs, women, youth, cooperatives, low-income households, and community enterprises.',
    proposedActivities: [
      'Deliver household financial literacy, savings, and transparent bookkeeping clinics',
      'Mentor women-led and family microenterprises in product quality and pricing',
      'Facilitate community cooperative formation and ethical governance workshops',
      'Connect artisans and food producers to fair digital and neighborhood markets',
    ],
    expectedOutcomes:
      'Stronger microenterprise financial practices, resilient women-led income initiatives, and accountable community cooperatives.',
    measurableIndicators: [
      'Microentrepreneurs & women leaders completing enterprise clinics',
      'Community cooperatives receiving governance & bookkeeping mentorship',
      'Verified participant enterprises adopting structured financial tracking',
    ],
    potentialFundingThemes: [
      'Livelihood development',
      'Entrepreneurship',
      'Financial inclusion',
      'Social enterprise',
      'Inclusive economic growth',
    ],
    partnershipOpportunities: [
      'Microfinance & cooperative development institutions',
      'DTI / LGU livelihood offices & business schools',
      'Responsible impact investors & CSR livelihood funds',
    ],
    status: 'Proposed / Open for Partnership',
    projectLocation: 'Community Outreach & Enterprise Training Hubs',
    projectDuration: '12–18 Months (Indicative Schedule)',
    indicativeBudgetLabel: 'Pending starter-kit & enterprise mentorship grant scoping (PHP)',
    projectReadiness: 'Curriculum & Intake Framework Prepared',
    meFramework:
      'Pre/post business-readiness diagnostics, transparent cooperative governance checklists, and 6-month enterprise check-ins.',
    isAiInitiative: false,
    isAdditional: false,
  },
  {
    programCode: 'DEV-08',
    programNumber: '08',
    title: 'Digital Inclusion & Community Technology Access',
    shortDescription:
      'Establish community digital access initiatives, technology learning centers, digital literacy programs, and technology-enabled community services.',
    developmentProblem:
      'Many students, seniors, and rural households remain excluded from online education, government e-services, and safe digital participation.',
    proposedSolution:
      'Equip community digital access stations with guided literacy coaching, senior-friendly tech helpdesks, and safe online-service navigation.',
    developmentSector: 'Digital Inclusion & Community Tech',
    sdgNumbers: [4, 8, 9, 10, 17],
    sdgTargets: ['9.c ICT & internet access', '4.4 Digital literacy skills', '10.2 Inclusive access'],
    divisionId: 5,
    objectives: [
      'Improve access to digital technology',
      'Strengthen digital literacy',
      'Reduce the digital divide',
      'Support technology-enabled education',
      'Improve access to online services',
    ],
    targetBeneficiaries:
      'Students, senior citizens, rural communities, unemployed individuals, and underserved households.',
    proposedActivities: [
      'Set up shared community computer & tablet learning stations with safe connectivity',
      'Run senior citizen digital confidence and online scam-prevention clinics',
      'Provide guided access to online scholarships, e-government portals, and jobs',
      'Host open digital resource workshops for neighborhood educators and youth',
    ],
    expectedOutcomes:
      'Narrowed household digital divide, safer online navigation for seniors and youth, and higher utilization of public digital services.',
    measurableIndicators: [
      'Shared community learning workstations maintained and utilized',
      'Senior citizens and students completing foundational digital literacy modules',
      'Verified community members assisted with safe online service access',
    ],
    potentialFundingThemes: [
      'Digital inclusion',
      'Connectivity',
      'Digital transformation',
      'Technology education',
      'Community innovation',
    ],
    partnershipOpportunities: [
      'Telecom & connectivity social-impact programs',
      'Hardware refurbishment partners & technology foundations',
      'Public libraries & local school districts',
    ],
    status: 'Proposed / Open for Partnership',
    projectLocation: 'GOTHG Community Learning Centers & Partner Chapels',
    projectDuration: '12–24 Months (Indicative Schedule)',
    indicativeBudgetLabel: 'Pending workstation hardware & connectivity sponsorship (PHP)',
    projectReadiness: 'Architecture & Accessibility Guidelines Defined',
    meFramework:
      'Station utilization logs, pre/post digital confidence surveys, and accessibility audits ensuring senior and PWD usability.',
    isAiInitiative: false,
    isAdditional: false,
  },
  // ============================================================
  // AI DEVELOPMENT PROGRAMS SECTION (PROGRAMS 09–12)
  // GOTHG AI Innovation & Development Network (Initiative of GOTHG Church Incorporated)
  // ============================================================
  {
    programCode: 'DEV-09',
    programNumber: '09',
    title: 'AI Research & Responsible Innovation Laboratory',
    shortDescription:
      'Develop and evaluate responsible AI technologies for education, agriculture, community services, environmental monitoring, and institutional development.',
    developmentProblem:
      'Local community organizations rarely have access to applied, ethically governed AI research capacity tailored to Philippine community needs and privacy laws.',
    proposedSolution:
      'Operate a human-governed research laboratory inside GOTHG Church Incorporated to test, benchmark, and document safe AI prototypes under strict RA 10173 safeguards.',
    developmentSector: 'AI Research & Responsible Innovation',
    sdgNumbers: [4, 8, 9, 16, 17],
    sdgTargets: ['9.5 Scientific & tech research', '16.6 Accountable institutions', '17.6 Technology cooperation'],
    divisionId: 3,
    objectives: [
      'Advance responsible, human-centered AI research aligned with community needs',
      'Evaluate model accuracy, bias, privacy compliance (RA 10173), and transparency',
      'Publish open institutional learnings and safety evaluation benchmarks',
    ],
    targetBeneficiaries:
      'Community researchers, local educators, students, agricultural coordinators, and civic program teams.',
    proposedActivities: [
      'AI research and experimentation',
      'Prototype development',
      'Machine learning education',
      'AI application testing',
      'Responsible AI evaluation',
      'Research collaboration',
    ],
    expectedOutcomes:
      'Audited, transparent AI evaluation frameworks and non-commercial community prototypes reviewed by qualified human supervisors.',
    measurableIndicators: [
      'Responsible AI safety & privacy evaluations documented',
      'Applied community prototypes tested in sandboxed staging environments',
      'Academic and research collaborations formalized via written MoAs',
    ],
    potentialFundingThemes: [
      'AI research',
      'Science and technology',
      'Innovation',
      'Digital transformation',
      'Institutional capacity development',
    ],
    partnershipOpportunities: [
      'University computer science departments & research consortia',
      'Global AI safety & public-interest technology grantmakers',
      'Philippine science & technology agencies (e.g., DOST-aligned calls)',
    ],
    status: 'Proposed Institutional Initiative',
    projectLocation: 'GOTHG AI Innovation & Development Lab (Hybrid & Local Hub)',
    projectDuration: '12–24 Months (Phased Research Roadmap)',
    indicativeBudgetLabel: 'Pending research compute, lab equipment & fellowship grants (PHP)',
    projectReadiness: 'Governance Charter & 18-Agent Sandbox Policy Active',
    meFramework:
      'Human-in-the-loop audit logs, RA 10173 data-minimization reviews, bias/accuracy rubrics, and peer-reviewed technical memos.',
    isAiInitiative: true,
    isAdditional: false,
  },
  {
    programCode: 'DEV-10',
    programNumber: '10',
    title: 'AI Academy & Workforce Skills Development',
    shortDescription:
      'Provide accessible AI education and technology training to prepare individuals for the future workforce.',
    developmentProblem:
      'Youth, career-shifters, and community educators face steep barriers to structured, ethical AI and software engineering education.',
    proposedSolution:
      'Deliver practical cohort-based curricula covering AI literacy, programming, data analytics, automation, robotics foundations, and responsible AI ethics.',
    developmentSector: 'AI Education & Workforce Skills',
    sdgNumbers: [4, 8, 9, 10],
    sdgTargets: ['4.4 Youth & adult ICT skills', '8.2 Productivity & tech upgrading', '10.2 Inclusive opportunity'],
    divisionId: 3,
    objectives: [
      'Equip learners with practical AI literacy and software development capabilities',
      'Prepare youth and women for technology-enabled employment and enterprise',
      'Embed ethical reasoning and data-privacy awareness across all cohorts',
    ],
    targetBeneficiaries:
      'Students, unemployed youth, women in tech, teachers, and small-business builders.',
    proposedActivities: [
      'AI literacy training',
      'Programming and software development',
      'Data analytics',
      'Automation',
      'Robotics education',
      'AI-assisted business development',
      'Responsible AI training',
    ],
    expectedOutcomes:
      'Equitable community access to future-ready AI and coding fluency with verified capstone portfolios.',
    measurableIndicators: [
      'Learners completing foundational and applied AI Academy tracks',
      'Capstone community projects presented for mentor evaluation',
      'Scholarships awarded (only verified sponsorships counted)',
    ],
    potentialFundingThemes: [
      'STEM education',
      'Workforce development',
      'Digital skills',
      'Employment',
      'Technology education',
    ],
    partnershipOpportunities: [
      'Tech philanthropy workforce grants & cloud/AI learning credits',
      'Industry software mentors & university faculty volunteers',
      'Local schools and vocational training centers',
    ],
    status: 'Proposed Institutional Initiative',
    projectLocation: 'GOTHG Education & AI Academy Centers',
    projectDuration: '12 Months (Modular Cohorts)',
    indicativeBudgetLabel: 'Pending instructor stipends, lab kits & scholarship funding (PHP)',
    projectReadiness: 'Curriculum Outline & LMS Enrollment Portal Ready',
    meFramework:
      'Pre/post skills assessments, practical project rubrics, attendance verification, and post-graduation employment tracking.',
    isAiInitiative: true,
    isAdditional: false,
  },
  {
    programCode: 'DEV-11',
    programNumber: '11',
    title: 'AI Workforce & Community Service Automation',
    shortDescription:
      'Develop AI assistants and automation systems to support community services, institutional administration, program management, and development reporting.',
    developmentProblem:
      'Small non-profit teams spend disproportionate staff hours on manual scheduling, document formatting, and multi-program reporting instead of direct community service.',
    proposedSolution:
      'Deploy human-supervised AI assistants within the GOTHG platform to accelerate drafting, volunteer coordination, and transparent impact reporting without replacing human accountability.',
    developmentSector: 'AI Civic & Institutional Automation',
    sdgNumbers: [8, 9, 10, 16, 17],
    sdgTargets: ['16.6 Transparent accountable institutions', '9.c Digital service capacity', '17.18 Data reporting'],
    divisionId: 5,
    objectives: [
      'Reduce administrative bottlenecks across community outreach and program operations',
      'Enforce mandatory human approval gates before any external communication or disbursement',
      'Maintain immutable audit trails for every AI-assisted workflow',
    ],
    targetBeneficiaries:
      'Ministry coordinators, volunteer leads, social service staff, and community members seeking timely guidance.',
    proposedActivities: [
      'AI program administration assistants',
      'Volunteer coordination',
      'Document processing',
      'Project monitoring',
      'Community information services',
      'Automated reporting',
      'Administrative workflow automation',
    ],
    expectedOutcomes:
      'Faster, more consistent community response times paired with strict human-in-the-loop governance and zero autonomous financial or public publishing.',
    measurableIndicators: [
      'Authorized human-reviewed workflow drafts completed',
      '100% human approval compliance on public communications and grants',
      'Immutable audit log coverage across all 18 specialized agents',
    ],
    potentialFundingThemes: [
      'Digital transformation',
      'Public-service innovation',
      'Institutional capacity',
      'Responsible automation',
    ],
    partnershipOpportunities: [
      'Non-profit technology grants & civic innovation fellowships',
      'AI safety & governance advisory partners',
      'Civic digital-infrastructure coalitions',
    ],
    status: 'Pilot Governance Framework Active',
    projectLocation: 'GOTHG Integrated Digital Community Platform',
    projectDuration: '12 Months (Continuous Supervised Rollout)',
    indicativeBudgetLabel: 'Pending API usage grants & engineering support (PHP)',
    projectReadiness: 'Platform 18-Agent Orchestrator & Approval Queue Built',
    meFramework:
      'Human-approval conversion rate, latency/usage telemetry, zero-PII leak audits, and quarterly governance reviews.',
    isAiInitiative: true,
    isAdditional: false,
  },
  {
    programCode: 'DEV-12',
    programNumber: '12',
    title: 'AI for Climate, Agriculture & Sustainable Communities',
    shortDescription:
      'Explore AI applications for agriculture, climate monitoring, environmental protection, disaster preparedness, and sustainable resource management.',
    developmentProblem:
      'Local farmers and community disaster volunteers lack accessible analytical tools to interpret localized weather patterns, crop stress, and energy efficiency data.',
    proposedSolution:
      'Pilot low-cost environmental sensor integrations paired with human-verified AI decision-support summaries for community agriculture, water, energy, and disaster readiness.',
    developmentSector: 'AI for Climate, AgriTech & Sustainability',
    sdgNumbers: [2, 6, 7, 11, 13, 15],
    sdgTargets: ['2.4 Sustainable food systems', '13.1 Climate hazard readiness', '7.3 Energy efficiency'],
    divisionId: 6,
    objectives: [
      'Support smallholder gardens with practical weather, soil, and crop-care insights',
      'Improve local environmental monitoring and early hazard awareness',
      'Evaluate energy and water conservation patterns across community facilities',
    ],
    targetBeneficiaries:
      'Smallholder farmers, community garden stewards, local DRRM volunteers, and sustainability coordinators.',
    proposedActivities: [
      'AI-assisted crop monitoring',
      'Climate data analysis',
      'Environmental monitoring',
      'Disaster preparedness support',
      'Energy efficiency analysis',
      'Sustainable resource management',
    ],
    expectedOutcomes:
      'Evidence-based local climate and agricultural guidance validated by agricultural specialists and disaster coordinators before community sharing.',
    measurableIndicators: [
      'Community garden & watershed sensor pilots evaluated',
      'Seasonal climate & crop advisories reviewed by local agronomists',
      'Facility energy & water efficiency benchmarks logged',
    ],
    potentialFundingThemes: [
      'Climate technology',
      'Agritech',
      'Environmental innovation',
      'Smart communities',
      'Sustainable development research',
    ],
    partnershipOpportunities: [
      'Climate-tech philanthropy & agritech research universities',
      'Weather/climate open-data agencies & DRRM networks',
      'Clean-energy & IoT sensor hardware partners',
    ],
    status: 'Proposed Institutional Initiative',
    projectLocation: 'Partner Community Farms & Climate Resilience Hubs',
    projectDuration: '12–24 Months (Pilot & Research Phase)',
    indicativeBudgetLabel: 'Pending sensor hardware & climate-tech research funding (PHP)',
    projectReadiness: 'Concept & Research Protocol Stage',
    meFramework:
      'Field agronomist validation against sensor readings, seasonal yield comparisons, and documented open-science evaluations.',
    isAiInitiative: true,
    isAdditional: false,
  },
];

export const ADDITIONAL_SUSTAINABLE_INITIATIVES: SustainableInitiativeSpec[] = [
  {
    programCode: 'DEV-13',
    programNumber: 'A1',
    title: 'Affordable Housing & Community Infrastructure',
    shortDescription:
      'Collaborate with local stakeholders on safe, resilient community housing repairs, accessible walkways, and shared neighborhood infrastructure.',
    developmentProblem:
      'Substandard roofing, poor drainage, and inaccessible paths place low-income families, seniors, and persons with disabilities at heightened risk during storms.',
    proposedSolution:
      'Coordinate volunteer-assisted minor home resilience repairs, accessible ramps, and climate-resilient shared community spaces.',
    developmentSector: 'Housing & Community Infrastructure',
    sdgNumbers: [1, 9, 10, 11],
    sdgTargets: ['11.1 Safe & resilient housing', '11.7 Accessible public spaces'],
    divisionId: 2,
    objectives: [
      'Support weather-resilient minor home improvements for vulnerable households',
      'Improve physical accessibility (ramps & safe pathways) for seniors and PWDs',
      'Strengthen neighborhood shared shelter and meeting infrastructure',
    ],
    targetBeneficiaries: 'Vulnerable households, senior citizens, persons with disabilities, and typhoon-affected families.',
    proposedActivities: [
      'Household safety and accessibility assessments',
      'Community-built wheelchair ramps and basic weatherproofing repairs',
      'Shared neighborhood drainage and pathway clearing drives',
    ],
    expectedOutcomes: 'Safer, more accessible home and community environments verified via completion inspections.',
    measurableIndicators: ['Households assessed & assisted', 'Accessible community pathways/ramps completed'],
    potentialFundingThemes: ['Affordable housing', 'Resilient infrastructure', 'Accessibility', 'Community upgrading'],
    partnershipOpportunities: ['Habitat/shelter NGOs', 'Local civil engineers & architects', 'LGU engineering & CSR material donors'],
    status: 'Exploratory / Partnership Seeking',
    projectLocation: 'Partner Barangays (Assessment Pending)',
    projectDuration: '12 Months (Indicative)',
    indicativeBudgetLabel: 'Pending materials & engineering assessment (PHP)',
    projectReadiness: 'Exploratory Concept Stage',
    meFramework: 'Pre/post safety checklists and signed household completion sign-offs.',
    isAiInitiative: false,
    isAdditional: true,
  },
  {
    programCode: 'DEV-14',
    programNumber: 'A2',
    title: 'Clean Water, Sanitation & Hygiene',
    shortDescription:
      'Expand safe drinking-water access, WASH literacy, handwashing stations, and community sanitation stewardship.',
    developmentProblem:
      'Contaminated water sources after flooding and gaps in hygiene facilities elevate preventable waterborne health risks.',
    proposedSolution:
      'Install community water-filtration and handwashing points alongside school and household WASH education.',
    developmentSector: 'Water & Sanitation (WASH)',
    sdgNumbers: [3, 6, 11],
    sdgTargets: ['6.1 Safe drinking water', '6.2 Sanitation & hygiene access'],
    divisionId: 6,
    objectives: [
      'Provide reliable community potable water filtration stations',
      'Conduct practical WASH and safe water storage workshops',
      'Maintain hygienic sanitation facilities at community learning centers',
    ],
    targetBeneficiaries: 'Off-grid households, schoolchildren, families in flood-prone zones, and community centers.',
    proposedActivities: [
      'Community water quality testing referrals & filtration unit installation',
      'Handwashing station setup in community hubs and partner schools',
      'Family WASH hygiene & rainwater catchment training',
    ],
    expectedOutcomes: 'Safer daily hydration and improved community hygiene practices.',
    measurableIndicators: ['Filtration/handwashing stations operational', 'Families completing WASH orientations'],
    potentialFundingThemes: ['WASH', 'Clean water', 'Public health', 'Sanitation'],
    partnershipOpportunities: ['Water-access NGOs', 'Local water districts', 'Hygiene & filtration corporate sponsors'],
    status: 'Exploratory / Partnership Seeking',
    projectLocation: 'Priority Off-Grid & Flood-Prone Communities',
    projectDuration: '12 Months (Indicative)',
    indicativeBudgetLabel: 'Pending water-testing & filtration unit costing (PHP)',
    projectReadiness: 'Exploratory Concept Stage',
    meFramework: 'Periodic water-potability test records and facility maintenance checklists.',
    isAiInitiative: false,
    isAdditional: true,
  },
  {
    programCode: 'DEV-15',
    programNumber: 'A3',
    title: 'Child Protection & Youth Development',
    shortDescription:
      'Nurture safe learning environments, character formation, arts, sports, mentoring, and safeguarding awareness for children and youth.',
    developmentProblem:
      'Children and adolescents in underserved neighborhoods need safe, supervised spaces for holistic learning, protection awareness, and positive mentorship.',
    proposedSolution:
      'Deliver safeguarding-compliant youth mentoring circles, after-school enrichment, and digital safety education.',
    developmentSector: 'Child Protection & Youth',
    sdgNumbers: [4, 5, 10, 16],
    sdgTargets: ['16.2 Child protection', '4.1 Holistic youth learning'],
    divisionId: 3,
    objectives: [
      'Provide safe, supervised enrichment and mentoring for children and youth',
      'Educate families and volunteers on child safeguarding and online safety',
      'Build youth civic leadership and servant-hearted teamwork',
    ],
    targetBeneficiaries: 'Children, adolescents, parents, and screened youth mentors.',
    proposedActivities: [
      'After-school reading, arts, and character-formation clubs',
      'Mandatory safeguarding & online child-safety workshops for mentors and parents',
      'Youth civic service and peer-leadership camps',
    ],
    expectedOutcomes: 'Stronger child-safe community standards and engaged youth leadership cohorts.',
    measurableIndicators: ['Volunteers completing child-safeguarding clearance', 'Youth participating in enrichment cohorts'],
    potentialFundingThemes: ['Child protection', 'Youth development', 'Safeguarding', 'Education'],
    partnershipOpportunities: ['Child-welfare organizations', 'School guidance networks', 'Youth-focused foundations'],
    status: 'Exploratory / Partnership Seeking',
    projectLocation: 'GOTHG Youth & Education Centers',
    projectDuration: '12 Months (Annual Academic Cycle)',
    indicativeBudgetLabel: 'Pending enrichment kit & safeguarding training budget (PHP)',
    projectReadiness: 'Safeguarding Policy Baseline Drafted',
    meFramework: 'Strict volunteer vetting logs, parent consent verification, and attendance records.',
    isAiInitiative: false,
    isAdditional: true,
  },
  {
    programCode: 'DEV-16',
    programNumber: 'A4',
    title: "Gender Equality & Women's Empowerment",
    shortDescription:
      'Advance women’s leadership, safe family support networks, legal/social referral awareness, and equitable economic opportunities.',
    developmentProblem:
      'Women often shoulder disproportionate unpaid care burdens while facing barriers to leadership representation and enterprise capital.',
    proposedSolution:
      'Create women’s leadership fellowships, peer-support circles, skills-to-enterprise mentoring, and safe referral pathways.',
    developmentSector: 'Gender Equality & Leadership',
    sdgNumbers: [1, 5, 8, 10],
    sdgTargets: ['5.5 Women leadership participation', '5.1 Equal rights & dignity'],
    divisionId: 4,
    objectives: [
      'Expand leadership representation of women in church and community councils',
      'Connect women with skills training, financial literacy, and cooperative networks',
      'Ensure confidential family protection referral pathways',
    ],
    targetBeneficiaries: 'Women, mothers, solo parents, young women leaders, and families.',
    proposedActivities: [
      'Women in Community Leadership & Governance mentorship cohorts',
      'Solo-parent livelihood & household budgeting workshops',
      'Confidential referral coordination with accredited VAWC/social-welfare desks',
    ],
    expectedOutcomes: 'Greater women-led enterprise participation and stronger family-safety support.',
    measurableIndicators: ['Women completing leadership fellowships', 'Women-led initiatives supported'],
    potentialFundingThemes: ['Gender equality', "Women's empowerment", 'Leadership', 'Inclusive livelihoods'],
    partnershipOpportunities: ["Women's rights & empowerment NGOs", 'LGU Gender & Development (GAD) offices', 'Women-in-tech sponsors'],
    status: 'Exploratory / Partnership Seeking',
    projectLocation: 'Community Care & Leadership Centers',
    projectDuration: '12 Months (Indicative)',
    indicativeBudgetLabel: 'Pending fellowship & workshop support scoping (PHP)',
    projectReadiness: 'Concept & Referral Protocol Stage',
    meFramework: 'Cohort completion logs and confidential service feedback.',
    isAiInitiative: false,
    isAdditional: true,
  },
  {
    programCode: 'DEV-17',
    programNumber: 'A5',
    title: 'Peacebuilding & Social Cohesion',
    shortDescription:
      'Foster neighborhood harmony, interfaith & civic dialogue, restorative conflict mediation, and compassionate community solidarity.',
    developmentProblem:
      'Social polarization, family conflict, and economic stress erode neighborhood trust and mutual cooperation.',
    proposedSolution:
      'Convene restorative dialogue circles, community peace-ambassador training, and collaborative multi-sector neighborhood service days.',
    developmentSector: 'Peacebuilding & Governance',
    sdgNumbers: [10, 16, 17],
    sdgTargets: ['16.1 Reduce all forms of violence', '16.7 Inclusive participatory dialogue'],
    divisionId: 1,
    objectives: [
      'Strengthen neighborhood trust and compassionate mutual aid',
      'Train community leaders in active listening and peaceful conflict mediation',
      'Promote civic unity across diverse community backgrounds',
    ],
    targetBeneficiaries: 'Neighborhood leaders, youth peacemakers, families, and civic associations.',
    proposedActivities: [
      'Community dialogue forums and restorative mediation workshops',
      'Multi-group neighborhood cleanups and solidarity fellowships',
      'Youth peacebuilding and civic ethics seminars',
    ],
    expectedOutcomes: 'Stronger neighborhood cohesion and equipped local peace mediators.',
    measurableIndicators: ['Dialogue circles hosted', 'Community volunteers trained in mediation'],
    potentialFundingThemes: ['Peacebuilding', 'Social cohesion', 'Civic participation', 'Community mediation'],
    partnershipOpportunities: ['Civic & interfaith peace networks', 'Barangay lupon mediation partners', 'Peacebuilding foundations'],
    status: 'Exploratory / Partnership Seeking',
    projectLocation: 'Partner Barangays & Sanctuary Halls',
    projectDuration: '12 Months (Indicative)',
    indicativeBudgetLabel: 'Pending forum & facilitation material costing (PHP)',
    projectReadiness: 'Exploratory Concept Stage',
    meFramework: 'Participant engagement logs and post-workshop cohesion surveys.',
    isAiInitiative: false,
    isAdditional: true,
  },
  {
    programCode: 'DEV-18',
    programNumber: 'A6',
    title: 'Cultural Heritage & Community Tourism',
    shortDescription:
      'Preserve local Philippine heritage, traditional crafts, community storytelling, and ethical eco-cultural learning visits.',
    developmentProblem:
      'Local craft traditions and neighborhood histories risk fading while community artisans lack dignified cultural-enterprise channels.',
    proposedSolution:
      'Document oral histories through GOTHG Media Center and support artisan showcases and educational community-garden eco-tours.',
    developmentSector: 'Culture, Media & Eco-Tourism',
    sdgNumbers: [8, 11, 12],
    sdgTargets: ['11.4 Protect cultural & natural heritage', '8.9 Sustainable community tourism'],
    divisionId: 5,
    objectives: [
      'Preserve local stories, crafts, and community heritage archives',
      'Create ethical micro-income pathways for local artisans and guides',
      'Integrate ecological stewardship into educational community visits',
    ],
    targetBeneficiaries: 'Local artisans, elders, youth storytellers, and visiting school/community groups.',
    proposedActivities: [
      'Elder oral-history video & audio archiving by Media Center volunteers',
      'Community artisan craft fairs and heritage storytelling exhibitions',
      'Guided educational walks showcasing urban gardens and sustainable living',
    ],
    expectedOutcomes: 'Preserved community cultural memory and dignified market visibility for local artisans.',
    measurableIndicators: ['Cultural stories archived', 'Artisans showcased in community events'],
    potentialFundingThemes: ['Cultural preservation', 'Sustainable tourism', 'Creative economy', 'Community media'],
    partnershipOpportunities: ['Local tourism & heritage councils', 'Artisan guilds & museums', 'Documentary & cultural grants'],
    status: 'Exploratory / Partnership Seeking',
    projectLocation: 'GOTHG Media Center & Community Garden Grounds',
    projectDuration: '12 Months (Indicative)',
    indicativeBudgetLabel: 'Pending archive equipment & showcase setup costing (PHP)',
    projectReadiness: 'Exploratory Concept Stage',
    meFramework: 'Published archive counts and artisan participation logs.',
    isAiInitiative: false,
    isAdditional: true,
  },
  {
    programCode: 'DEV-19',
    programNumber: 'A7',
    title: 'Research, Monitoring & Development Data',
    shortDescription:
      'Strengthen community needs assessments, ethical impact measurement, open transparency reporting, and RA 10173-compliant data governance.',
    developmentProblem:
      'Community initiatives often struggle to demonstrate verifiable outcomes because baseline data and standardized M&E frameworks are absent.',
    proposedSolution:
      'Maintain standardized indicator registries separating Planned, Reported, and Verified metrics, supported by ethical participatory research.',
    developmentSector: 'Research, M&E & Data Governance',
    sdgNumbers: [9, 16, 17],
    sdgTargets: ['17.18 High-quality timely disaggregated data', '16.6 Institutional accountability'],
    divisionId: 5,
    objectives: [
      'Establish zero-fabrication M&E standards across all GOTHG development programs',
      'Conduct participatory community needs baselines prior to program launch',
      'Publish transparent annual SDG impact audits and CSV/JSON datasets',
    ],
    targetBeneficiaries: 'Program coordinators, partner agencies, donors, and community stakeholders.',
    proposedActivities: [
      'Community baseline & post-program evaluation surveys',
      'Data privacy (RA 10173) impact assessments and anonymization audits',
      'Public impact dashboard and annual verification reporting',
    ],
    expectedOutcomes: 'Auditable, transparent development evidence trusted by partners and communities.',
    measurableIndicators: ['Programs with complete baseline & M&E plans', 'Quarterly verified impact audits published'],
    potentialFundingThemes: ['Development research', 'Monitoring & evaluation', 'Data governance', 'Transparency'],
    partnershipOpportunities: ['University research centers & statisticians', 'Development evaluation institutes', 'Open-data coalitions'],
    status: 'Operational Core Capability',
    projectLocation: 'GOTHG Platform & Research Desk',
    projectDuration: 'Continuous Institutional Function',
    indicativeBudgetLabel: 'Pending external research fellowship & audit co-funding (PHP)',
    projectReadiness: 'M&E Registry & Export Engine Implemented',
    meFramework: 'Strict Planned vs. Reported vs. Verified separation with Compliance Officer sign-off.',
    isAiInitiative: false,
    isAdditional: true,
  },
  {
    programCode: 'DEV-20',
    programNumber: 'A8',
    title: 'Community Partnerships & Volunteer Development',
    shortDescription:
      'Build structured volunteer onboarding, skills-based service matching, verified hour tracking, and multi-sector coalition building.',
    developmentProblem:
      'Willing community volunteers and civic partners often lack coordinated onboarding, clear role matching, and transparent recognition.',
    proposedSolution:
      'Operate unified volunteer registration, training orientation, division-based assignment, and verified service-hour certification.',
    developmentSector: 'Partnerships & Volunteerism',
    sdgNumbers: [10, 16, 17],
    sdgTargets: ['17.17 Effective public, private & civil society partnerships', '10.2 Civic inclusion'],
    divisionId: 2,
    objectives: [
      'Recruit, train, and equip compassionate community volunteers across all 6 divisions',
      'Track verified volunteer service hours with coordinator accountability',
      'Cultivate transparent, MoA-governed coalitions with civic and institutional partners',
    ],
    targetBeneficiaries: 'Community volunteers, youth leaders, professionals, and partner NGOs/LGUs.',
    proposedActivities: [
      'Volunteer orientation & RA 10173 privacy stewardship briefings',
      'Skills-to-division volunteer deployment and leadership mentorship',
      'Annual partner & volunteer stewardship recognition assembly',
    ],
    expectedOutcomes: 'Engaged, well-trained volunteer corps and durable multi-sector partnerships.',
    measurableIndicators: ['Active trained volunteers onboarded', 'Verified volunteer hours logged', 'Active signed partner MoAs'],
    potentialFundingThemes: ['Volunteerism', 'Civic engagement', 'Partnership capacity building', 'Civil society'],
    partnershipOpportunities: ['Corporate employee volunteering programs', 'University NSTP/service-learning offices', 'Civic volunteer networks'],
    status: 'Active Onboarding Infrastructure',
    projectLocation: 'All GOTHG Divisions & Partner Sites',
    projectDuration: 'Ongoing Institutional Program',
    indicativeBudgetLabel: 'Pending volunteer training & kit sponsorship (PHP)',
    projectReadiness: 'Volunteer Portal & Hour Verification Live',
    meFramework: 'Verified volunteer hours ledger, orientation completion records, and annual partner reviews.',
    isAiInitiative: false,
    isAdditional: true,
  },
];

export const FULL_SUSTAINABLE_PORTFOLIO: SustainableInitiativeSpec[] = [
  ...MAIN_SUSTAINABLE_PROGRAMS,
  ...ADDITIONAL_SUSTAINABLE_INITIATIVES,
];
