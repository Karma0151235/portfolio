# Portfolio: design

Date: 2026-12-07 · Owner: Stephen Tee (GitHub `Karma0151235`) · Deploy: Vercel

Decided through live mockups (kept in `.superpowers/brainstorm/`, gitignored). The user asked to build the full site now and judge it afterwards, so open items are marked as *builder's call* and are expected to change.

## 1. Intent

A personal site that makes a reader think "this person is a damn good product/strategy operator", without ever saying "product manager". It should read naturally to strategy, consulting and product hiring (and AI/FDE roles), and differentiate through an unusual background: CS, theology, statistics.

The design language is **architectural storytelling**: every section is a drawing that explains itself, and outcomes are woven into the drawing, not listed beside it. The tone is quiet (Palantir-like restraint, modern SF startup) with a few genuinely impressive moments.

### Goals
- A recruiter gets who he is and what he's done within 60 seconds of landing.
- Every job and featured project is a short story with quantified outcomes, explained visually.
- Real products are usable on the site: live demos, videos and the Scratch game embedded inline.
- Physics where it means something and doubles as navigation.
- Fast and accessible: the site works without WebGL, without sound and with reduced motion.

### Non-goals
- No CMS or blog engine: content lives in typed TS/MDX files in the repo.
- No contact form backend: links only.
- No analytics in v1.

### Anti-goals (would be failure even if it works)
- Mouse-disperse particles, or physics with no meaning.
- Loud or "tryhard" styling: serif display fonts, game-like controls, a walkable character (all rejected by the user).
- Saying "I am a product manager" outright.
- A visitor who can't find the work because the 3D is in the way: plain links must always exist.

## 2. Visual system

| Token | Value | Use |
|---|---|---|
| paper | `#FAFAF7` (pages), `#F7F8FA` (home) | backgrounds |
| ink | `#1F3FBF` | lines, labels, links |
| text | `#0E1A33`; mute `#4A5570` | copy |
| vermilion | `#B4361C` | **only** outcomes, numbers and the single most important thing in view |
| room floor | `#EDF0F8` | page background after entering a room |

- Type: **Inter** (300/400/500) for everything and **JetBrains Mono** for labels, eyebrows, figure captions and metadata. No serif.
- Hairline blueprint grid (24px, ink at ~5%) behind drawings.
- Motion tokens: ease-out `cubic-bezier(.23,1,.32,1)` for UI and in-out `cubic-bezier(.77,0,.175,1)` for page and clip transitions; 150/200/300ms for UI, with exits about 20% faster than entries; press `scale(.97)`.
- `prefers-reduced-motion`: no camera flights, model shown static and pre-built, figures shown in their final state, fades only.

## 3. Information architecture

```
/                     Home: card model (site map)
/experience           Experience room: flow map of jobs
/experience/[slug]    job story page (junzo, ambank, axium)
/work                 Work room: flow map of products
/work/[slug]          product story page (finintel, aegis, terang, minto, maustudy, mst)
/education            Foundations: section drawing
/repository           hidden room: non-featured products + essays
/repository/[slug]    essay page (MDX)
/contact              short, direct
```

Every room is a real route, so sharing, refresh, the Back button and ⌘-click all work. The home-to-room camera flight is a client-side transition into that route. Deep links load the room directly, with a fast version of the descent.

## 4. Home: the card model

- **Headline:** "From the business case to the build." with the sub-line "Strategy, product and AI · Kuala Lumpur". Top-left, with plain nav links bottom-left (experience · work · education · contact). *Builder's call on the exact copy; the user asked for one succinct phrase.*
- **The model:** a white card architectural model of a cathedral-like plan, drawn with ultramarine edges and soft real-time shadows on paper-white. The rooms are the site map:
  - west door = Contact
  - nave = Experience
  - transept = Work
  - choir + apse = Education
  - small octagonal chapter house off the cloister = Repository (unlabelled until hovered)
  - aisles, cloister and columns are context only
- **Intro:** the page opens as a flat plan (top-down), then the walls spring up room by room as the camera tilts to axonometric. Takes about 1.5s.
- **Turntable physics:**
  - Drag sideways spins the model with momentum and friction.
  - Releasing blends straight into a constant idle spin in the same direction, **with no pause** (the user was explicit).
  - Vertical drag tilts within limits and rubber-bands back past them.
- **Hover:** a room's walls rise slightly on a spring, its floor tints, and its label shows.
- **Enter a room:**
  1. Other walls drop away, staggered by distance.
  2. The model turns square while the camera descends top-down and frames the room.
  3. The room's floor rect expands (clip-path) into the page.
  - Back / Esc / "← plan" reverses it and the building rebuilds.
- **Sound (opt-in, off by default, one toggle, persisted):** entering a room plays one soft tone through a convolution reverb sized to that room (big nave, small chapter house), because that's how stone rooms really sound. No other sound in v1.
- **No WebGL / reduced motion:** a static SVG plan with the same rooms as links.

## 5. Room pattern: flow map → story page

Experience and Work share one template.

### 5.1 Flow map (room landing)
A three-column, Sankey-like flow: **category → item → outcome**. Ink flows along the edges as an animated dash. Hovering an item highlights its path and dims the others; clicking opens its story page. Keyboard: Tab or arrows move between items, Enter opens.
- **Work:** problem space (Public sector, Finance, Retail ops, Education, Consumer) → product → outcome (Award-winning / Live & shipped / Prototype). Items that are live or playable carry a `● LIVE` / `▶ PLAYABLE` mark.
- **Experience:** sector or function → role (Junzo, AmBank, Axium; chronological) → outcome type (e.g. Executive buy-in / Operating model / Adoption). *Builder's call on the categories.*

### 5.2 Story page (every job and featured product)
- **Header:** eyebrow (index · dates or event), title, org or tagline, then one sentence with the headline outcome in vermilion.
- **Steps 1 · 2 · 3:** numbered only. Underneath they are Situation / Complication / Resolution, but **never labelled as such**. Each step is a two-column row, with concise copy on the left and **its own 3D sketch figure** on the right.
  - Each figure builds as it scrolls in and is complete by mid-screen.
  - Figures never overwrite each other.
  - Each figure has a caption (`FIG. n · …`).
- **Sketch rendering:** three.js, orthographic axonometric camera, white card faces with soft shadows, and edges drawn with overshoot past the corners plus a faint second stroke (architect's hand sketch). Thin parts use single light strokes. A slow oscillating turntable keeps the figure alive.
- **Callout labels:** in the figure margin on a paper chip, with a big value line plus a mono caption and a dotted leader line to a dot on the model. Lines never cross text.
- **Outcome:** a row of 3–4 big vermilion numbers that count up on view.
- **Products also get:**
  - A viewer with tabs: Live demo (iframe, loaded on click with a skeleton), Video (YouTube nocookie embed), Post (LinkedIn, opens out), plus Repo ↗.
  - A small animated system diagram of the pipeline.
- **Navigation:** previous/next story at the foot, and back to the room's flow map.
- **Implementation note:** one shared WebGL renderer with scissor viewports (no context per figure), rendered only while visible.

### 5.3 Figures per story (*builder's call*; the user judges after)

| Story | 1 | 2 | 3 |
|---|---|---|---|
| AmBank | city of ~50 blocks, 10 flagship towers in vermilion | leaning tower of 90+ artefact sheets ringed by 65+ team blocks, swaying as it grows | 40 sheets fall, 50 align into a spine, an XL gate rises, small initiatives pass and XL ones stop for review |
| Axium | 12 tier-1 groups as towers (siloed) | agentic PoCs as small structures bridging to the towers | aqueduct "USD 10M+ pipeline" connecting them, plus the standardised operating model |
| Junzo | 50+ people working across scattered manual paper processes | migration: one HRMS platform rising, with a sprint cadence | adoption 95% (people inside the structure), manual time −90% |
| FinIntel | analysts and stacks of filings | multi-agent pipeline over a vector store | audit-ready brief to the CFTO; 60% automated |
| Aegis | call → hospital with a "lost minute" gap | speech triage → human confirm → pre-alert | the golden minute protected |
| Terang | scattered public documents | extraction → reconciliation | a cited portal where every figure is tethered to its source |
| Minto | campaign miss and debate | variance explainer + option compare | an approval-ready brief with receipts |
| MauStudy | solo grind | game loop + spaced repetition | multiplayer rooms, two languages |
| MST | lost first-time visitor | onboarding + tutorial | location finder; Top 3 + 2× Sponsors' Choice |

## 6. Education: "Foundations" (*builder's call*; the user asked for something other than a flow map)

A section drawing cut through the ground beneath the building: three strata, which are what the building stands on.
- **Lancaster & Sunway, BSc CS:** First Class, Dean's List, RM48k scholarships.
- **St. Paul's Theological College, BA Theology, Ministry & Mission:** the 3-year leadership formation is woven in here (debating ethical strategy and corporate governance with leaders including Dato' Sri Idris Jala, the BCG-SEA Head of Alumni and an ex-Khazanah VP).
- **University of Malaya, Master of Applied Statistics:** transferred from MSc Statistics, GPA 3.85.
- **42 Malaysia:** included as a thinner layer.

The drawing builds stratum by stratum on scroll. Each stratum has callouts, and the piers from the building above visibly rest on it.

## 7. Repository (hidden)

Reached only via the chapter house on the model, a quiet footer mark, or ⌘K.
- **Two shelves:**
  - Essays: 2–3, MDX, full reading layout. **Placeholder until the user supplies them.**
  - Non-featured products, each with a small plate, links and embeds: Protect Night City (Scratch, playable inline), HCAM-NeuMF recommender (FYP), News Classifier ANN, Fuzzy crop irrigation, Student performance model, GA scheduler, Snake (Scala), MoM automation PoC, Smart Recipe Analyzer, TikTok Shop case comp, Malaysia–Thailand Budget 2027 analysis, Kattis solutions, 42 projects (Libft, ft_printf, get_next_line).

## 8. Global

- **⌘K palette:** rooms, every story, résumé (PDF), copy email, sound toggle. No animation.
- **Recognition:** shown on the Contact page and woven into story headers. Includes Sea × OpenAI Codex Top 10, Figma Make-a-thon Top 3 + 2× Sponsors' Choice, Accenture 2nd Runner-Up, Talentbank Top 8%, Oliver Wyman selected, AmBank HackLab 3rd.
- **Contact:** email, LinkedIn, GitHub, Kattis, and a résumé download. **The email is a config value; the user confirms whether to publish it.**
- **Accessibility:**
  - Semantic HTML, focus-visible rings and a skip link.
  - Every 3D interaction has a link equivalent, and figures carry text alternatives (the callouts are real DOM).
  - Mute is the default.
- **Performance:**
  - Three.js lazy-loaded per route; DPR capped at 2.
  - Rendering pauses offscreen or when the tab is hidden.
  - Iframes load on click.
  - Target INP ≤ 200ms and no CLS.

## 9. Approaches considered

1. **Next.js + React Three Fiber + Motion, static export on Vercel (chosen).** File-based routes give real URLs per room and story. R3F composes 3D scenes as components, so the figure-per-step pattern stays declarative. Motion handles the shared-layout and clip transitions. Vercel is the target.
2. **Astro + vanilla three.js islands.** Lighter pages, but the persistent home model plus camera flight into routes fights Astro's page model, and more interaction code gets hand-wired.
3. **Single-page vanilla app (like the mockups).** Fastest to start and proven in the mockups, but no per-room URLs or SEO, and the code grows unmaintainable across ~10 story pages.

Chosen: 1. The mockups' vanilla three.js code ports directly into R3F or imperative three inside components.

## 10. Content source

- **Facts:** `~/Downloads/Stephen_Tee_Resume-3.pdf`, the GitHub profile README and the repo list. LinkedIn was not machine-readable.
- **Story copy:** a first draft written from those facts. Situation/complication framing is drafted and must be fact-checked by the user. Nothing invented beyond framing; unknowns are left out rather than guessed.

## 11. Left to the builder

The exact figure geometry, Experience flow-map categories, the Education drawing details, copy polish, the OG image and favicon (a small plan glyph), and the 404 page (a "room not on the plan" drawing).
