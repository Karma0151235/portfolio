import type { Story } from './types'

const GH = 'https://github.com/Karma0151235/'

export const work: Story[] = [
  {
    slug: 'finintel',
    kind: 'work',
    index: '01',
    title: 'FinIntel',
    org: 'Multi-agent market intelligence',
    event: '3rd place · AmBank Group HackLab 2.0 · Feb 2026',
    lede: { text: 'Specialised agents doing the analyst\'s legwork, audit-ready by default:', highlight: '60% of manual financial analysis automated.' },
    flow: { category: 'Finance', outcome: 'Award-winning' },
    status: 'award',
    logo: ['ambank'],
    media: { video: 'ABiwPSwpz3g', repo: GH + 'Hacklab2.0' },
    system: ['Filings & news', 'Milvus index', 'Analyst agents', 'Audit check', 'CFTO brief'],
    steps: [
      {
        heading: 'Days of gathering before any judgement.',
        body: 'Financial analysts spent most of their time **assembling** market intelligence by hand: filings, news, numbers. The thinking only started once the gathering was done.',
        figure: {
          builder: 'stack',
          params: { sheets: 48, ring: 8 },
          caption: 'The manual pile',
          labels: [{ anchor: 'top', value: 'Manual', caption: 'FILINGS, NEWS, FIGURES', side: 'right', dy: -20 }],
        },
      },
      {
        heading: 'Split the job across specialists.',
        body: 'We designed a **multi-agent framework** over a **Milvus** vector store: each agent owns one part of the analysis, and an audit step checks the output before anyone sees it.',
        figure: {
          builder: 'pipeline',
          params: { stations: ['Filings', 'Milvus', 'Agents', 'Audit', 'Brief'] },
          caption: 'The agent pipeline',
          labels: [
            { anchor: 'station2', value: 'Analyst agents', caption: 'ONE JOB EACH', side: 'left', dy: -40 },
            { anchor: 'station3', value: 'Audit-ready', caption: 'CHECKED BEFORE DELIVERY', side: 'right', red: true, dy: 40 },
          ],
        },
      },
      {
        heading: 'Presented to the people who would use it.',
        body: 'FinIntel automated ==60% of manual financial analysis== workflows. We presented it to AmBank\'s ==Group CFTO== and senior leaders from Microsoft and Huawei Malaysia, and placed **3rd of 18 teams**.',
        figure: {
          builder: 'platform',
          params: { tiers: 3, podium: true },
          caption: 'Audit-ready, to the top',
          labels: [
            { anchor: 'top', value: '60%', caption: 'ANALYSIS AUTOMATED', side: 'right', red: true, dy: -20 },
            { anchor: 'base', value: '3rd / 18', caption: 'HACKLAB 2.0', side: 'left', dy: 40 },
          ],
        },
      },
    ],
    outcomes: [
      { value: 60, suffix: '%', caption: 'manual analysis automated' },
      { value: '3rd', caption: 'of 18 teams, HackLab 2.0' },
      { value: 'CFTO', caption: 'presented to AmBank Group CFTO' },
    ],
  },
  {
    slug: 'aegis',
    kind: 'work',
    index: '02',
    title: 'Aegis',
    org: 'AI copilot for 999 ambulance dispatch',
    event: 'GIGABYTE × NVIDIA DGX Spark Hackathon · ACE Malaysia 2026',
    lede: { text: 'Copilot, not autopilot: AI drafts the triage and the pre-alert, a human confirms every call,', highlight: 'to protect the golden minute.' },
    flow: { category: 'Public sector', outcome: 'Prototype' },
    status: 'prototype',
    media: { repo: GH + 'Hackermen_GIGABYTExNvidia_Hackathon' },
    system: ['999 call audio', 'Speech triage', 'Human confirms', 'Hospital pre-alert'],
    steps: [
      {
        heading: 'The minute between the call and the hospital.',
        body: 'In emergency dispatch, the first minute decides a lot. Yet there is a **gap** between what the caller says and what the receiving hospital knows is coming.',
        figure: {
          builder: 'gap',
          params: { from: '999 call', to: 'Hospital', closed: false },
          caption: 'The lost minute',
          labels: [{ anchor: 'gap', value: 'The golden minute', caption: 'LOST BETWEEN CALL AND HOSPITAL', side: 'right', red: true, dy: -30 }],
        },
      },
      {
        heading: 'Draft fast, confirm human.',
        body: 'Aegis turns the call\'s speech into a **structured triage** and drafts the **hospital pre-alert**. A dispatcher confirms every call before anything is sent.',
        figure: {
          builder: 'pipeline',
          params: { stations: ['Call', 'Triage', 'Human', 'Pre-alert'], gateAt: 2 },
          caption: 'Speech to pre-alert',
          labels: [{ anchor: 'station2', value: 'Human confirms', caption: 'EVERY CALL', side: 'left', red: true, dy: -40 }],
        },
      },
      {
        heading: 'The hospital knows before the ambulance arrives.',
        body: 'An end-to-end flow from **speech triage to hospital pre-alert**, built on NVIDIA DGX Spark.',
        figure: {
          builder: 'gap',
          params: { from: '999 call', to: 'Hospital', closed: true },
          caption: 'The gap, bridged',
          labels: [{ anchor: 'gap', value: 'Pre-alerted', caption: 'BEFORE ARRIVAL', side: 'right', red: true, dy: -30 }],
        },
      },
    ],
    outcomes: [
      { value: '1 min', caption: 'the golden minute, protected by design' },
      { value: 100, suffix: '%', caption: 'of calls confirmed by a human' },
      { value: 'DGX', caption: 'built on NVIDIA DGX Spark' },
    ],
  },
  {
    slug: 'terang',
    kind: 'work',
    index: '03',
    title: 'Terang',
    org: 'Public-works transparency portal',
    event: 'Alibaba Cloud × Developer Kaki QodeFest 2026',
    lede: { text: 'Malaysia\'s infrastructure spending, rebuilt from public sources:', highlight: 'every figure cited, no receipt, no number.' },
    flow: { category: 'Public sector', outcome: 'Live & shipped' },
    status: 'live',
    media: { live: 'https://terang4u.vercel.app', repo: GH + 'terang-alibaba' },
    system: ['Gazettes & tenders', 'Extraction', 'Reconciliation', 'Cited portal'],
    steps: [
      {
        heading: 'Public, but not readable.',
        body: 'Public-works spending is technically public, but it is **scattered** across documents that nobody reads end to end.',
        figure: {
          builder: 'scatter',
          params: { count: 40, ordered: false, sheets: true },
          caption: 'Scattered public records',
          labels: [{ anchor: 'cluster', value: 'Scattered', caption: 'GAZETTES · TENDERS · REPORTS', side: 'left', dy: 30 }],
        },
      },
      {
        heading: 'Rebuild it, and keep the receipts.',
        body: 'Terang extracts and reconciles the figures from public sources, and refuses to show **any number without its citation**.',
        figure: {
          builder: 'pipeline',
          params: { stations: ['Sources', 'Extract', 'Reconcile', 'Cite'] },
          caption: 'From documents to cited figures',
          labels: [{ anchor: 'station3', value: 'Cited', caption: 'EVERY FIGURE', side: 'right', red: true, dy: -40 }],
        },
      },
      {
        heading: 'A portal anyone can audit.',
        body: 'A live portal where every figure is ==tethered to its source==, so a citizen or a journalist can check it themselves.',
        figure: {
          builder: 'scatter',
          params: { count: 40, ordered: true, sheets: true },
          caption: 'Every figure tethered',
          labels: [{ anchor: 'cluster', value: '100%', caption: 'FIGURES CITED', side: 'right', red: true, dy: -30 }],
        },
      },
    ],
    outcomes: [
      { value: 100, suffix: '%', caption: 'of figures cited to a public source' },
      { value: 'Live', caption: 'portal, open to anyone' },
      { value: 'QodeFest', caption: 'Alibaba Cloud × Developer Kaki 2026' },
    ],
  },
  {
    slug: 'minto',
    kind: 'work',
    index: '04',
    title: 'Minto',
    org: 'Decision copilot for retail operations',
    lede: { text: 'From "why did we miss plan?" to a decision someone can sign:', highlight: 'an approval-ready brief, with a receipt for every figure.' },
    flow: { category: 'Retail ops', outcome: 'Live & shipped' },
    status: 'live',
    media: { live: 'https://minto-iota.vercel.app', repo: GH + 'minto_HACKERMEN' },
    system: ['Campaign data', 'Variance explainer', 'Option compare', 'Approval brief'],
    steps: [
      {
        heading: 'A missed plan, and days of debate.',
        body: 'When a campaign misses plan, ops teams lose days **arguing about why** instead of deciding what to do next.',
        figure: {
          builder: 'gap',
          params: { from: 'Plan', to: 'Actual', closed: false, vertical: true },
          caption: 'Plan versus actual',
          labels: [{ anchor: 'gap', value: 'The miss', caption: 'WHY? NOBODY AGREES', side: 'right', red: true, dy: -30 }],
        },
      },
      {
        heading: 'Explain, compare, then draft.',
        body: 'Minto **explains the variance**, lays the options side by side, then **drafts the brief**, with a receipt for every figure.',
        figure: {
          builder: 'pipeline',
          params: { stations: ['Data', 'Explain', 'Compare', 'Brief'] },
          caption: 'Decision pipeline',
          labels: [{ anchor: 'station2', value: 'Options', caption: 'SIDE BY SIDE', side: 'left', dy: -40 }],
        },
      },
      {
        heading: 'A decision someone can sign.',
        body: 'The output is an ==approval-ready brief==: the explanation, the trade-offs, and the recommended call, ready for sign-off.',
        figure: {
          builder: 'platform',
          params: { tiers: 3 },
          caption: 'Approval-ready',
          labels: [{ anchor: 'top', value: '1 brief', caption: 'READY TO SIGN', side: 'right', red: true, dy: -20 }],
        },
      },
    ],
    outcomes: [
      { value: 1, caption: 'approval-ready brief per question' },
      { value: 100, suffix: '%', caption: 'figures with a receipt' },
      { value: 'Live', caption: 'working demo, end to end' },
    ],
  },
  {
    slug: 'maustudy',
    kind: 'work',
    index: '05',
    title: 'MauStudy',
    org: 'SPM revision game',
    lede: { text: 'Revision as a game: answer right and you upgrade from toy bike to spaceship,', highlight: 'in BM and English, playable now.' },
    flow: { category: 'Education', outcome: 'Live & shipped' },
    status: 'playable',
    media: { live: 'https://brillion-nine.vercel.app', repo: GH + 'ilmucode-maustudy' },
    system: ['Question bank', 'Spaced repetition', 'Game loop', 'Multiplayer rooms'],
    steps: [
      {
        heading: 'Revision is a lonely grind.',
        body: 'SPM revision is mostly **one student, one stack of past papers**, and students drop it.',
        figure: {
          builder: 'crowd',
          params: { count: 1, grouped: false, solo: true },
          caption: 'One student, one stack',
          labels: [{ anchor: 'inside', value: 'Solo', caption: 'AND EASY TO QUIT', side: 'right', dy: -30 }],
        },
      },
      {
        heading: 'Make the right answer move you.',
        body: 'Every correct answer **upgrades your vehicle**, from toy bike to spaceship, with **spaced repetition** underneath so the right questions come back at the right time.',
        figure: {
          builder: 'pipeline',
          params: { stations: ['Questions', 'Spacing', 'Game loop', 'Upgrade'] },
          caption: 'The learning loop',
          labels: [{ anchor: 'station1', value: 'Spaced repetition', caption: 'UNDERNEATH', side: 'left', dy: 40 }],
        },
      },
      {
        heading: 'Then make it social.',
        body: '**Live multiplayer rooms** turn revision into something friends do together, in ==Bahasa Melayu and English==.',
        figure: {
          builder: 'crowd',
          params: { count: 24, grouped: true },
          caption: 'Multiplayer rooms',
          labels: [{ anchor: 'inside', value: 'Live rooms', caption: 'BM · ENGLISH', side: 'right', red: true, dy: -30 }],
        },
      },
    ],
    outcomes: [
      { value: 2, caption: 'languages, one game' },
      { value: 'Live', caption: 'multiplayer rooms' },
      { value: 'Playable', caption: 'in the browser, right now' },
    ],
  },
  {
    slug: 'mst',
    kind: 'work',
    index: '06',
    title: 'MST Onboarding',
    org: 'Onboarding, tutorial and location finder for MST Golf Arena',
    event: 'Figma Make-a-thon Kuala Lumpur · Oct 2026',
    lede: { text: 'Designing the first five minutes of a visit:', highlight: 'Top 3 and both Sponsors\' Choice awards.' },
    flow: { category: 'Consumer', outcome: 'Award-winning' },
    status: 'award',
    logo: ['figma', 'mst'],
    media: { post: 'https://www.linkedin.com/feed/update/urn:li:activity:7521771641627107328/', repo: GH + 'mst-golf_figma-make-a-thon' },
    system: ['First visit', 'Onboarding', 'Tutorial', 'Location finder'],
    steps: [
      {
        heading: 'A first visit with no map.',
        body: 'First-time visitors to MST Golf Arena didn\'t know **how to start**, or **where to go**.',
        figure: {
          builder: 'scatter',
          params: { count: 18, ordered: false, wander: true },
          caption: 'A lost first visit',
          labels: [{ anchor: 'cluster', value: 'Where to?', caption: 'FIRST-TIME VISITORS', side: 'left', dy: 30 }],
        },
      },
      {
        heading: 'Design the first five minutes.',
        body: 'We designed the path in: **onboarding**, a short **tutorial**, then a **location finder** for the arena.',
        figure: {
          builder: 'pipeline',
          params: { stations: ['Arrive', 'Onboard', 'Tutorial', 'Find'] },
          caption: 'The path in',
          labels: [{ anchor: 'station3', value: 'Location finder', caption: 'WHERE TO GO', side: 'right', dy: -40 }],
        },
      },
      {
        heading: 'Chosen by the judges and both sponsors.',
        body: 'The flows placed ==Top 3== at the Figma Make-a-thon KL and won ==both Sponsors\' Choice awards== (MST Golf Arena and Airfoil Studio).',
        figure: {
          builder: 'platform',
          params: { tiers: 3, podium: true },
          caption: 'Top 3',
          labels: [{ anchor: 'top', value: 'Top 3', caption: '+ 2× SPONSORS\' CHOICE', side: 'right', red: true, dy: -20 }],
        },
      },
    ],
    outcomes: [
      { value: 'Top 3', caption: 'Figma Make-a-thon KL' },
      { value: 2, suffix: '×', caption: 'Sponsors\' Choice awards' },
      { value: 3, caption: 'flows: onboarding, tutorial, finder' },
    ],
  },
]
