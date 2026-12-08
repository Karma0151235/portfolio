import type { Story } from './types'

export const experience: Story[] = [
  {
    slug: 'junzo',
    kind: 'experience',
    index: '01',
    title: 'Digital Transformation',
    org: 'Junzo Sdn. Bhd.',
    dates: 'Jan – Apr 2025',
    term: 'Internship',
    lede: {
      text: 'I moved a whole consultancy onto one HR platform, and people actually used it:',
      highlight: '95% adoption, 90% less manual processing.',
    },
    flow: { category: 'Operations', outcome: 'Adoption' },
    logo: ['junzo'],
    steps: [
      {
        heading: 'Fifty people, a pile of manual HR work.',
        body: 'Junzo runs on **50+ executives and consultants**. HR processes lived in scattered manual workflows that every team handled its own way.',
        figure: { builder: 'desks', params: { count: 50, teams: 6 }, frustum: 19, caption: 'Every team, its own paperwork', labels: [ { anchor: 'cluster', value: '50+', caption: 'EXECUTIVES & CONSULTANTS', side: 'left', dy: 30 }, { anchor: 'pile', value: 'Manual', caption: 'A DIFFERENT PILE PER TEAM', side: 'right', dy: -30 } ], brief: "Claim: 50+ people, HR handled differently by every team. Drawing: desks in six team clusters, each stacking its paperwork its own way." },
      },
      {
        heading: 'A migration nobody could afford to stall.',
        body: 'Moving a company-wide system mid-flight risks two parallel ways of working. I directed the HRMS migration end to end in **Agile sprints**, so each team moved in a short, reversible step.',
        figure: { builder: 'sprints', params: { steps: 5, teams: 6 }, caption: 'One sprint, one step', labels: [ { anchor: 'top', value: 'HRMS', caption: 'ONE PLATFORM', side: 'right', dy: -20, red: true }, { anchor: 'base', value: 'Agile', caption: 'SPRINT BY SPRINT', side: 'left', dy: 40 } ], brief: "Claim: the migration ran in Agile sprints, each team moving in a short reversible step. Drawing: stepping slabs from the old way to the platform; teams cross one slab per sprint." },
      },
      {
        heading: 'The new way became the only way.',
        body: 'Teams moved in and stayed: ==95% platform adoption==, and manual processing time fell by ==90%==.',
        figure: {
          builder: 'crowd',
          params: { count: 54, grouped: true },
          caption: 'Everyone inside the structure',
          labels: [
            { anchor: 'inside', value: '95%', caption: 'PLATFORM ADOPTION', side: 'right', red: true, dy: -30 },
            { anchor: 'outside', value: '−90%', caption: 'MANUAL PROCESSING TIME', side: 'left', red: true, dy: 40 },
          ],
          brief: "Claim: teams moved in and stayed (95% adoption, \u221290% manual time). Drawing: everyone standing inside the one structure.",
        },
      },
    ],
    outcomes: [
      { value: 95, suffix: '%', caption: 'platform adoption' },
      { value: 90, suffix: '%', caption: 'less manual processing time' },
      { value: 50, suffix: '+', caption: 'executives and consultants migrated' },
    ],
  },
  {
    slug: 'ambank',
    kind: 'experience',
    index: '02',
    title: 'Strategic Transformation',
    org: 'AmBank Group · Enterprise Project Management Office',
    dates: 'Apr – Aug 2026',
    term: 'Internship',
    lede: {
      text: 'I redesigned how a bank governs its biggest projects, then made the new way the easy way:',
      highlight: '~60% faster phase-gate compliance across 65+ teams.',
    },
    flow: { category: 'Banking', outcome: 'Operating model' },
    logo: ['ambank'],
    steps: [
      {
        heading: 'A portfolio that outgrew its rulebook.',
        body: 'The Enterprise PMO oversees **~50 initiatives a year**, headlined by **10+ flagships above RM100M** in CapEx each. Every one of them runs through the same operating model.',
        figure: {
          builder: 'city',
          params: { count: 50, flagships: 10 },
          caption: 'The portfolio, 1:2000',
          labels: [
            { anchor: 'corner', value: '~50', caption: 'INITIATIVES A YEAR', side: 'left', dy: 60 },
            { anchor: 'flagship', value: '10+ flagships', caption: '>RM100M CAPEX EACH', side: 'right', red: true, dy: -40 },
          ],
          brief: "Claim: ~50 initiatives a year, 10+ flagships over RM100M. Drawing: the portfolio as a city at 1:2000, flagships as the tall vermilion towers.",
        },
      },
      {
        heading: 'Governance had become a paper tower.',
        body: 'Passing a phase gate meant producing **90+ artefacts**. Across **65+ teams** that made compliance slow and fragile, and the largest initiatives risked being obsolete by the time they landed.',
        figure: {
          builder: 'stack',
          params: { sheets: 90, ring: 65 },
          caption: 'Artefacts per project',
          frustum: 13,
          labels: [
            { anchor: 'top', value: '90+', caption: 'ARTEFACTS PER PROJECT', side: 'right', red: true, dy: -30 },
            { anchor: 'ring', value: '65+', caption: 'DELIVERY TEAMS', side: 'left', dy: 40 },
          ],
          brief: "Claim: 90+ artefacts per phase gate across 65+ teams. Drawing: a tower of paper per project ringed by the delivery teams.",
        },
      },
      {
        heading: 'One spine, one gate, signed off at the top.',
        body: 'I wrote the business case that won the ==Group CFTO\'s sign-off== to restructure the PMO\'s operating model. Then I made compliance the path of least resistance: a single SharePoint governance spine that cut required artefacts from ==90+ to 50==, and one standard gate for XL initiatives (>RM5M CapEx, >RM1M OpEx or >75% risk) with enforced requirements and vendor due-diligence timelines.',
        figure: {
          builder: 'spineGate',
          params: { keep: 50, drop: 40 },
          caption: 'The spine and the XL gate',
          frustum: 14,
          labels: [
            { anchor: 'spine', value: '50', caption: 'ARTEFACTS, ONE SPINE', side: 'left', red: true, dy: -50 },
            { anchor: 'gate', value: 'XL gate', caption: '>RM5M CAPEX · >RM1M OPEX · >75% RISK', side: 'right', red: true, dy: -30 },
            { anchor: 'spineTop', value: 'Group CFTO', caption: 'SIGNED OFF', side: 'left', dy: 70 },
          ],
          brief: "Claim: one SharePoint spine cut artefacts 90+ \u2192 50 and one XL gate, signed off by the Group CFTO. Drawing: the stack collapses onto a single spine; the rest fall away; the XL gate stands at the end.",
        },
      },
    ],
    outcomes: [
      { value: 60, prefix: '~', suffix: '%', caption: 'faster phase-gate compliance (est.)' },
      { value: 50, from: 90, caption: 'required artefacts, down from 90+' },
      { value: 65, suffix: '+', caption: 'teams on one governance spine' },
      { value: 'CFTO', caption: 'group-level sign-off on the restructure' },
    ],
  },
  {
    slug: 'axium',
    kind: 'experience',
    index: '03',
    title: 'AI Forward Deployed Engineer',
    org: 'Axium Industries Group',
    dates: 'Oct – Dec 2026',
    term: 'Internship',
    lede: {
      text: 'I built the proof before the pitch: agentic PoCs that brought C-suites at tier-1 conglomerates on board,',
      highlight: 'supporting a USD 10M+ enterprise pipeline.',
    },
    flow: { category: 'Enterprise AI', outcome: 'Executive buy-in' },
    logo: ['axium'],
    steps: [
      {
        heading: 'Twelve conglomerates, twelve sets of doubts.',
        body: 'Axium sells enterprise AI to **12 tier-1 multinational conglomerates**. Each one judges it from the top: Group C-level and senior executives who have seen plenty of AI decks.',
        figure: {
          builder: 'towers',
          params: { count: 12, siloed: true },
          caption: 'Twelve tier-1 groups',
          labels: [{ anchor: 'tallest', value: '12', caption: 'TIER-1 CONGLOMERATES', side: 'right', dy: -20 }],
          brief: "Claim: 12 tier-1 conglomerates, each judged from the top. Drawing: twelve separate towers, no links between them.",
        },
      },
      {
        heading: 'Decks don\'t move a C-suite. Working systems do.',
        body: 'I engineered **agentic proofs of concept** against each client\'s own problems and shaped the executive storyline around them, so the conversation started from something that already worked.',
        figure: { builder: 'boardroom', params: { seats: 8 }, caption: 'Something that already works, on the table', labels: [ { anchor: 'poc', value: 'Agentic PoCs', caption: 'BUILT PER CLIENT', side: 'right', dy: -30, red: true }, { anchor: 'deck', value: 'Decks', caption: 'SET ASIDE', side: 'left', dy: 30 } ], brief: "Claim: working agentic PoCs replaced decks in the C-suite conversation. Drawing: an executive table; the slide deck fades aside while a small working machine rises and runs in the middle." },
      },
      {
        heading: 'From proofs to a pipeline, and a way to scale it.',
        body: 'The PoCs earned Group C-level buy-in and supported a ==USD 10M+ enterprise pipeline== to drive firm valuation. I then standardised the firm\'s operating model for enterprise scale: commercial positioning, resource allocation and executive onboarding.',
        figure: {
          builder: 'bridge',
          params: { towers: 12, spans: 11 },
          caption: 'Twelve towers, one aqueduct',
          labels: [
            { anchor: 'aqueduct', value: 'USD 10M+', caption: 'ENTERPRISE PIPELINE', side: 'right', red: true, dy: 30 },
            { anchor: 'base', value: 'Operating model', caption: 'STANDARDISED FOR SCALE', side: 'left', dy: 50 },
          ],
          brief: "Claim: proofs became a USD 10M+ pipeline and a standard operating model. Drawing: the twelve towers joined by one vermilion aqueduct.",
        },
      },
    ],
    outcomes: [
      { value: 10, prefix: 'USD ', suffix: 'M+', caption: 'enterprise pipeline supported' },
      { value: 12, caption: 'tier-1 conglomerates engaged' },
      { value: 'C-level', caption: 'group executive buy-in' },
    ],
  },
]
